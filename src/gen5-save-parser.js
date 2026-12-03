/* TypeLink 2 — Pokémon Black 2 / White 2 save parser (read-only)
 * TypeLink 2 uses Pokémon Black 2 / White 2.
 * Supports raw 512 KiB Gen 5 saves and DeSmuME .dsv files with the 122-byte footer.
 * The parser never modifies the uploaded buffer.
 */
(function(global){
  "use strict";

  const PK5_SIZE=136;
  const PARTY_SIZE=220;
  const BW_PC_OFFSET=0x24400;
  const B2W2_PC_OFFSET=0x400;
  const PARTY_OFFSET=0x18E08;
  const GAME_VERSION_OFFSET=0x1941F;
  const PARTY_COUNT=6;
  const BOX_COUNT=24;
  const BOX_SLOTS=30;
  const DSV_FOOTER_MARKER="|-DESMUME SAVE-|";

  const ORDERS=[
    [0,1,2,3],[0,1,3,2],[0,2,1,3],[0,2,3,1],[0,3,1,2],[0,3,2,1],
    [1,0,2,3],[1,0,3,2],[1,2,0,3],[1,2,3,0],[1,3,0,2],[1,3,2,0],
    [2,0,1,3],[2,0,3,1],[2,1,0,3],[2,1,3,0],[2,3,0,1],[2,3,1,0],
    [3,0,1,2],[3,0,2,1],[3,1,0,2],[3,1,2,0],[3,2,0,1],[3,2,1,0]
  ];

  function u16(b,o){return b[o]|(b[o+1]<<8);}
  function u32(b,o){return ((b[o])|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0;}
  function utf16(b,o,count){
    let s="";
    for(let i=0;i<count;i++){
      const c=u16(b,o+i*2);
      if(c===0||c===0xffff)break;
      s+=String.fromCharCode(c);
    }
    return s;
  }
  function lcrngNext(seed){return (Math.imul(seed>>>0,0x41c64e6d)+0x6073)>>>0;}
  function xorRegion(b,seed,start=8,end=0x88){
    let s=seed>>>0;
    for(let o=start;o<end;o+=2){
      s=lcrngNext(s);
      const key=(s>>>16)&0xffff;
      const value=u16(b,o)^key;
      b[o]=value&255;b[o+1]=(value>>>8)&255;
    }
  }
  function decryptPk5(stored){
    const out=stored.slice(0,PK5_SIZE);
    const pid=u32(out,0);
    const checksum=u16(out,6);
    xorRegion(out,checksum);
    const idx=(((pid>>>13)&0x1f)%24);
    const order=ORDERS[idx];
    const blocks=[
      out.slice(8,40),out.slice(40,72),out.slice(72,104),out.slice(104,136)
    ];
    const canonical=new Array(4);
    for(let p=0;p<4;p++)canonical[order[p]]=blocks[p];
    for(let i=0;i<4;i++)out.set(canonical[i],8+i*32);
    return out;
  }
  function decryptBattleStats(stored){
    const out=stored.slice(0x88,0xD4);
    const pid=u32(stored,0);
    xorRegion(out,pid,0,0x4c);
    return out;
  }
  function isEmpty(stored){
    return u16(stored,6)===0;
  }
  function parsePokemon(stored,isParty){
    if(!stored||stored.length<PK5_SIZE||isEmpty(stored))return null;
    const d=decryptPk5(stored);
    const species=u16(d,8);
    const checksum=u16(stored,6);
    let calc=0;
    for(let o=8;o<PK5_SIZE;o+=2)calc=(calc+u16(d,o))&0xffff;
    if(!species||checksum!==calc)return null;
    const pid=u32(d,0);
    const ivs=u32(d,0x38);
    const pokemon={
      species_id:species,
      game_species_id:species,
      pid,
      nickname:utf16(d,0x48,11),
      nickname_is_custom:Boolean(ivs&0x80000000),
      level:null,
      exp:u32(d,0x10),
      held_item_id:u16(d,0x0A),
      game_held_item_id:u16(d,0x0A),
      ability_id:d[0x15],
      game_ability_id:d[0x15],
      ability_slot:null,
      friendship:d[0x14],
      nature_id:d[0x41],
      is_egg:Boolean(ivs&0x40000000),
      gender_flag:(d[0x40]>>>1)&0x03,
      form:(d[0x40]>>>3)&0x1f,
      shiny:((pid^u32(d,0x0c))&0xFFFF) < 8,
      moves:[u16(d,0x28),u16(d,0x2A),u16(d,0x2C),u16(d,0x2E)],
      game_moves:[u16(d,0x28),u16(d,0x2A),u16(d,0x2C),u16(d,0x2E)],
      move_pp:[d[0x30]&0x3f,d[0x31]&0x3f,d[0x32]&0x3f,d[0x33]&0x3f],
      move_pp_ups:[d[0x34]&0x03,d[0x35]&0x03,d[0x36]&0x03,d[0x37]&0x03],
      evs:[d[0x18],d[0x19],d[0x1A],d[0x1B],d[0x1C],d[0x1D]],
      ivs:[
        ivs&31,(ivs>>>5)&31,(ivs>>>10)&31,(ivs>>>15)&31,(ivs>>>20)&31,(ivs>>>25)&31
      ]
    };
    if(isParty){
      const stats=decryptBattleStats(stored);
      pokemon.level=stats[0x8c-0x88];
      pokemon.current_hp=u16(stats,0x8e-0x88);
      pokemon.max_hp=u16(stats,0x90-0x88);
      pokemon.current_stats={
        hp:pokemon.current_hp,
        max_hp:pokemon.max_hp,
        attack:u16(stats,0x92-0x88),
        defense:u16(stats,0x94-0x88),
        speed:u16(stats,0x96-0x88),
        special_attack:u16(stats,0x98-0x88),
        special_defense:u16(stats,0x9a-0x88)
      };
    }
    return pokemon;
  }

  function normalizeSave(input){
    const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
    if(bytes.length===0x80000)return bytes;
    if(bytes.length>0x80000){
      const tailStart=bytes.length-122;
      const marker=new TextDecoder("ascii",{fatal:false}).decode(bytes.slice(tailStart,Math.min(bytes.length,tailStart+16)));
      if(marker.includes(DSV_FOOTER_MARKER)){
        if(bytes.length!==0x80000+122)throw new Error("El archivo DSV tiene un tamaño inesperado; no se ha seleccionado ningún bloque para evitar leer una copia incorrecta.");
        return bytes.slice(0,0x80000);
      }
      // Some exports contain two 512 KiB regions. Select only when the game
      // version signature identifies exactly one B2W2 candidate; never guess
      // between two plausible saves or silently take the first half.
      if(bytes.length===0x100000){
        const first=bytes.slice(0,0x80000);
        const second=bytes.slice(0x80000,0x100000);
        const firstVersion=first[GAME_VERSION_OFFSET];
        const secondVersion=second[GAME_VERSION_OFFSET];
        const firstIsB2W2=firstVersion===22||firstVersion===23;
        const secondIsB2W2=secondVersion===22||secondVersion===23;
        if(firstIsB2W2&&!secondIsB2W2)return first;
        if(secondIsB2W2&&!firstIsB2W2)return second;
        if(firstIsB2W2&&secondIsB2W2){
          throw new Error("El archivo contiene dos bloques que parecen partidas de Negro 2 / Blanco 2. No podemos elegir con seguridad cuál es el más reciente; exporta la partida raw de 512 KiB desde tu emulador.");
        }
        throw new Error("No se encontró una región de 512 KiB identificable como Negro 2 / Blanco 2 dentro del archivo de 1 MiB.");
      }
      throw new Error("Formato de archivo ampliado no reconocido. Para evitar leer una copia incorrecta, exporta la partida raw de 512 KiB o el archivo DSV estándar.");
    }
    throw new Error("El archivo no tiene el tamaño esperado de una partida Gen 5 (512 KiB).");
  }

  function parseSave(input){
    const bytes=normalizeSave(input);
    if(bytes.length!==0x80000)throw new Error("La partida no tiene los 512 KiB esperados para una partida de Negro 2 / Blanco 2.");
    const gameVersion=bytes[GAME_VERSION_OFFSET];
    const isB2W2=gameVersion===22||gameVersion===23;
    if(!isB2W2){
      const detectedTitle=gameVersion===20?"Pokémon White":gameVersion===21?"Pokémon Black":"otra versión de Pokémon";
      throw new Error(`TypeLink 2 requiere una partida de Pokémon Negro 2 o Blanco 2. Se detectó: ${detectedTitle}.`);
    }
    const gameTitle=gameVersion===22?"Pokémon White 2":"Pokémon Black 2";
    const pcOffset=isB2W2?B2W2_PC_OFFSET:BW_PC_OFFSET;
    const trainer={
      name:utf16(bytes,0x19404,8),
      game_version:gameVersion,
      game_title:gameTitle,
      playtime_hours:u16(bytes,0x19424),
      playtime_minutes:bytes[0x19426],
      playtime_seconds:bytes[0x19427],
      money:u32(bytes,0x21100),
      badges:bytes[0x21104]
    };
    const party=[];
    for(let i=0;i<PARTY_COUNT;i++){
      const raw=bytes.slice(PARTY_OFFSET+i*PARTY_SIZE,PARTY_OFFSET+(i+1)*PARTY_SIZE);
      const mon=parsePokemon(raw,true);
      if(mon)party.push({...mon,slot:i+1});
    }
    const compatibility=global.TypeLinkCompatibility;
    const profileId=compatibility
      ?compatibility.detect(input,gameVersion,party)
      :"bw2-retail";
    const applyCompatibility=mon=>{
      if(!mon)return mon;
      if(!compatibility)return mon;
      const species=compatibility.resolvePokemon(profileId,mon.game_species_id);
      const moves=(mon.game_moves||mon.moves||[]).map(id=>id>0?compatibility.resolveMove(profileId,id):{id:0,resolved:true});
      const ability=compatibility.resolveAbility(profileId,mon.game_ability_id);
      const item=compatibility.resolveItem(profileId,mon.game_held_item_id);
      mon.compatibility_profile=profileId;
      mon.species_resolved=species.resolved;
      mon.species_id=species.id;
      mon.moves=moves.map(entry=>entry.resolved?entry.id:0);
      mon.move_resolution=moves;
      mon.ability_id=ability.resolved?ability.id:null;
      mon.ability_resolved=ability.resolved;
      mon.held_item_id=item.resolved?item.id:null;
      mon.item_resolved=item.resolved;
      if(profileId==="boundless-family"&&mon.game_species_id===886)mon.display_name="Rellor";
      else if(profileId==="boundless-family"&&mon.game_species_id===443)mon.display_name="Gible";
      else if(!species.resolved)mon.display_name="Especie interna #"+mon.game_species_id;
      return mon;
    };
    party.forEach(applyCompatibility);

    const boxes=[];
    for(let box=0;box<BOX_COUNT;box++){
      const slots=[];
      const boxBase=pcOffset+box*0x1000;
      for(let slot=0;slot<BOX_SLOTS;slot++){
        const off=boxBase+slot*PK5_SIZE;
        const raw=bytes.slice(off,off+PK5_SIZE);
        const mon=parsePokemon(raw,false);
        slots.push(mon?{...applyCompatibility(mon),slot:slot+1}:null);
      }
      boxes.push({number:box+1,slots});
    }
    return {
      format:"gen5-b2w2",
      parser_version:"typelink-sync-adaptive-2.1.0",
      compatibility_profile:profileId,
      compatibility_label:compatibility?.profiles?.[profileId]?.label||"Pokémon Negro 2 / Blanco 2",
      trainer,
      game_title:gameTitle,
      party,
      boxes,
      box_count:BOX_COUNT,
      occupied_pc_slots:boxes.reduce((n,b)=>n+b.slots.filter(Boolean).length,0)
    };
  }

  global.TypeLinkGen5SaveParser={parseSave,normalizeSave};
})(window);
