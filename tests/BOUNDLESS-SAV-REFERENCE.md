# TypeLink Sync — referencia de validación Boundless

Este documento registra el SAV de prueba disponible durante el desarrollo. Es una referencia de QA; no contiene ni modifica el archivo de partida.

## Archivo de referencia
- Nombre: `Boundless ESP - Random 518372.sav`
- Tamaño: 1.048.576 bytes (1 MiB)
- SHA-256: `d01bb62529f84038745d292b3a27bdcec985a994ebb436933149b747fcf787d8`
- Versión de juego detectada en el bloque activo: `23` (Pokémon Black 2)
- La segunda mitad del archivo no presenta una copia activa equivalente; la primera mitad es la región que se debe interpretar en esta muestra.

## Resultado esperado confirmado
- Equipo: 4 Pokémon válidos.
- Cajas del PC: 24.
- Espacios ocupados en PC: 0 de 720.
- Espacios vacíos: 720.
- Los cuatro registros del equipo superan la comprobación interna de checksum.
- Los 720 slots del PC tienen el campo de checksum a cero en esta muestra.

## Criterios de aceptación para el visor
1. Mostrar los cuatro Pokémon del equipo, sin alterar sus datos.
2. Mostrar las 24 cajas como vacías, sin avisos de corrupción.
3. No inventar nombres, especies, movimientos, habilidades ni objetos cuando la tabla de la ROM no los haya resuelto.
4. Calcular y mostrar el SHA-256 de la región interpretada para verificar que el archivo original no se modifica.
5. Mantener el importador en modo solo lectura; nunca escribir sobre el SAV.
6. No declarar compatibilidad completa con Boundless/aleatorizadores hasta contrastar las tablas de la ROM concreta con IDs conocidos.

## Estado actual
La estructura B2W2, los cuatro registros PK5 del equipo, los 720 espacios del PC y los bancos españoles de nombres de los tres ROMs suministrados han sido inspeccionados. Para esta muestra se han confirmado los nombres de especies, movimientos y habilidades indicados más abajo, además de las equivalencias de Pokédex nacional necesarias para los sprites.

**Pendiente antes de producción:** prueba visual en navegador y prueba integral de importación con una sesión autenticada de Supabase. No hay una ejecución de CI registrada para la rama de trabajo. Esta referencia de datos no equivale a una aprobación integral del flujo.

## Verificación de la tabla personal de Boundless

Se identificó `a/0/1/6` como la tabla personal B2W2 al contrastar registros de 76 bytes con la estructura `PersonalInfo5B2W2` de PKHeX (estadísticas en 0x00–0x05 y habilidades en 0x18–0x1A). Las entradas correspondientes a los cuatro IDs de especie del equipo están presentes.

Estadísticas base y habilidades leídas de los tres ROMs suministrados:

| ID interno | Estadísticas base (PS/ATQ/DEF/VEL/At.Esp/Def.Esp) | Habilidades original | Aleatorio 867981 | Aleatorio 518372 |
|---:|---|---|---|---|
| 443 | 58/70/45/42/40/45 | 8/0/24 | 217/0/140 | 8/0/24 |
| 906 | 75/50/85/45/115/100 | 28/28/140 | 182/182/235 | 28/28/140 |
| 919 | 85/110/76/56/65/82 | 30/119/139 | 33/97/49 | 30/119/139 |
| 958 | 120/112/65/78/80/75 | 33/91/104 | 67/136/245 | 33/91/104 |

Esto demuestra que 867981 modifica las habilidades de estos cuatro registros, mientras que 518372 conserva esos valores frente al ROM original. Los números son IDs de habilidad almacenados en la tabla, no nombres localizados. No se deben convertir a nombres hasta validar el índice de habilidades de Boundless y la selección de habilidad efectiva de cada Pokémon.

La comprobación anterior corrige una afirmación preliminar: la tabla sí es la tabla personal, no un archivo de cadenas. Aun así, no se debe extrapolar este resultado a todos los registros ni a todos los aleatorizadores.


## Registros PK5 descifrados del equipo

Se volvió a descifrar cada registro PK5 usando el orden de bloques Gen 5 (permutación por PID) y se comprobó el checksum. Los IDs de especie resultantes son **443, 906, 919 y 958**. En los cuatro casos, el byte de habilidad guardado coincide con la primera habilidad de su registro PersonalInfo en la ROM `518372`:

| Especie | Habilidad guardada en PK5 | Slots de habilidad en ROM 518372 | Movimientos guardados (IDs internos) |
|---:|---:|---|---|
| 443 | 8 | 8 / 0 / 24 | 450, 375, 42 |
| 906 | 28 | 28 / 28 / 140 | 53, 364, 588, 158 |
| 919 | 30 | 30 / 119 / 139 | 91, 116, 531, 10 |
| 958 | 33 | 33 / 91 / 104 | 224, 566, 909, 498 |

Esta coincidencia es una comprobación directa adicional de que la muestra corresponde a la familia de datos de `518372` para estos cuatro Pokémon. Los IDs de movimientos todavía son IDs internos: falta localizar y validar la tabla de nombres de movimientos de esa ROM antes de mostrarlos como nombres. Tampoco se deben presentar como definitivos nombres de habilidad personalizados sin resolver su tabla de texto.


## Localización de datos de movimientos y nombres

Se ha localizado la estructura de recursos de B2W2 en los tres ROMs suministrados:

- `a/0/2/1`: archivo NARC de datos de movimientos. En el ROM base contiene 920 entradas de 36 bytes cada una. Aquí se deben contrastar atributos de cada ID (tipo, potencia, precisión, PP y efectos), no extraer nombres.
- `a/0/0/2`: archivo NARC de mensajes del sistema. La documentación técnica de los recursos B2W2 identifica aquí los bancos de nombres de especies, movimientos, habilidades y objetos.
- `TEXT_BANK_MOVE_NAMES`, `TEXT_BANK_ABILITY_NAMES` y `TEXT_BANK_SPECIES_NAMES` son bancos separados. La tabla `generated/text_banks.txt` del proyecto de referencia pokebw2 confirma sus constantes y orden de bancos.
- La rutina del juego carga un nombre de movimiento usando su ID como índice en `TEXT_BANK_MOVE_NAMES`. Por tanto, el visor debe usar el ID interno de la ROM concreta y su banco de texto correspondiente; no basta con asumir que un ID personalizado equivale al ID nacional de PokéAPI.

Referencias técnicas consultadas: Project Pokémon RawDB (índice de recursos B2W2), investigación de ubicaciones NARC de Kaphotics y documentación/código de pokebw2 sobre bancos de texto y carga de nombres.

**Pendiente:** extraer y validar el banco de texto real de los ROMs Boundless (incluidos los bancos localizados al español) y contrastar los IDs de los cuatro Pokémon de prueba. La ubicación de los recursos ya está identificada, pero todavía no se ha aprobado un mapeo de nombres para producción.


## Índices de bancos de texto confirmados para B2W2

La referencia técnica de investigación de ROMs Gen 5 consultada identifica los bancos del archivo `a/0/0/2` en el orden retail B2W2:

- Especies: banco 90.
- Objetos: banco 64.
- Habilidades: banco 374.
- Movimientos: banco 403.

La misma referencia separa claramente `a/0/2/1` como datos de movimientos (atributos de batalla) y `a/0/0/2` como mensajes/nombres. Esto confirma que los IDs guardados deben resolverse contra los bancos de texto y que los atributos de movimientos deben leerse del NARC de movimientos, no del texto.

**Límite importante:** estos índices son la referencia del orden retail. Aunque los cuatro ROMs son de la familia Boundless Black 2, todavía hay que verificar que el aleatorizador no haya reordenado o sustituido esos bancos. La compatibilidad final debe comprobar las entradas reales de cada ROM y el idioma, antes de activar un mapeo. No se da por validado aún el nombre español de ningún ID de la muestra.


## Extracción y comparación de los bancos de nombres

Se implementó un lector de mensajes Gen 5 siguiendo el formato documentado por PPRE (`gen5get`): cabecera con bloques/entradas, tabla de offsets y cantidades de caracteres, y descifrado de cadenas con la clave rotatoria del formato. Se extrajeron los bancos españoles del NARC `a/0/0/2` en los tres ROMs suministrados.

Los bancos extraídos coinciden **entrada por entrada** entre el ROM original, el aleatorio `867981` y el aleatorio `518372`:

| Banco | Índice | Entradas | Comparación |
|---|---:|---:|---|
| Nombres de especies | 90 | 1086 | Idéntico en los 3 ROMs |
| Nombres de objetos | 64 | 1179 | Idéntico en los 3 ROMs |
| Nombres de habilidades | 374 | 414 | Idéntico en los 3 ROMs |
| Nombres de movimientos | 403 | 920 | Idéntico en los 3 ROMs |

Los IDs de los cuatro Pokémon del SAV se resuelven con los nombres españoles extraídos: **443 Gible**, **906 Rabsca**, **919 Trevenant** y **958 Basculegion**. Los movimientos del equipo también se resuelven por su ID interno, por ejemplo: 450 Picadura, 375 Psico-cambio, 42 Pin Misil, 53 Lanzallamas, 364 Amago, 588 Escudo Real y 909 Relámpago Súbito. Las habilidades 8, 28, 30 y 33 se leen como Velo Arena, Sincronía, Cura Natural y Nado Rápido, respectivamente.

Los índices internos de especie no siempre son números de Pokédex nacional. Para que el visor pueda pedir el nombre y sprite correctos a los catálogos externos, las equivalencias confirmadas de esta muestra son: 443→443 (Gible), 906→954 (Rabsca), 919→709 (Trevenant) y 958→902 (Basculegion). La equivalencia 886→953 (Rellor) ya estaba documentada en la Pokédex del juego.

**Cambio aplicado en `src/typelink-compatibility.js`:**
- Añadidas las equivalencias nacionales verificadas para 906, 919 y 958.
- Eliminada la conversión errónea 364→555: el banco de texto identifica el movimiento 364 como Amago, no Alarido.
- Los IDs de movimientos, habilidades y objetos dentro de los rangos de los bancos verificados se conservan sin conversión, en lugar de quedar marcados como desconocidos.

Esta verificación cubre los tres ROMs concretos entregados y los IDs mencionados. No demuestra que cualquier futura versión de Boundless mantenga los mismos bancos; una ROM distinta deberá volver a compararse.


## Extracción real de los bancos españoles de los tres ROMs

Se extrajo el NARC `a/0/0/2` de cada ROM y se descifraron los bancos Gen 5 con el esquema de cifrado de mensajes. Los cuatro archivos de banco son idénticos byte por byte entre el ROM original, el aleatorio 867981 y el aleatorio 518372:

| Banco | Índice | Entradas | SHA-256 |
|---|---:|---:|---|
| Objetos | 64 | 1.179 | `8c03bc5de92f…` |
| Especies | 90 | 1.086 | `00a3439119bd…` |
| Habilidades | 374 | 414 | `ada79aab93ed…` |
| Movimientos | 403 | 920 | `1e8a86bb212a…` |

Los hashes completos se calcularon sobre cada archivo NARC interno; los prefijos se incluyen aquí para identificación rápida. Los bancos descifrados empiezan con una entrada vacía/reservada en el índice 0.

### Nombres extraídos de los IDs guardados en el SAV

| Especie interna | Nombre en banco de especies | Habilidad interna | Nombre de habilidad | Movimientos internos → nombres |
|---:|---|---:|---|---|
| 443 | Gible | 8 | Velo Arena | 450 Picadura · 375 Psico-cambio · 42 Pin Misil |
| 906 | Rabsca | 28 | Sincronía | 53 Lanzallamas · 364 Amago · 588 Escudo Real · 158 Hip.Colmillo |
| 919 | Trevenant | 30 | Cura Natural | 91 Excavar · 116 Foco Energía · 531 Arrumaco · 10 Arañazo |
| 958 | Basculgion (texto exacto del banco) | 33 | Nado Rápido | 224 Megacuerno · 566 Golpe Fantasma · 909 Relámp. Súbito · 498 Guardia Baja |

La tabla demuestra que el banco español puede resolver los nombres de esos IDs internos directamente. Para sprites y consultas de PokéAPI se requiere una traducción separada de especie interna a número de Pokédex nacional; no se debe reutilizar el ID interno como si fuera siempre el número nacional.

**Corrección de una nota anterior:** el movimiento interno 364 aparece como **Amago** en el banco español extraído de los ROMs. Cualquier nota o equivalencia anterior que lo llamara “Alarido” es incorrecta y no debe utilizarse.

Esta extracción confirma los catálogos de nombres de las tres ROMs suministradas, pero no valida automáticamente todas las especies, formas, habilidades o movimientos posibles de cualquier otra ROM aleatorizada.


## Selección segura de archivos de 1 MiB

La normalización ya no asume que la primera mitad de cualquier archivo grande sea la partida:
- Para un archivo de exactamente 1 MiB, comprueba la firma de versión B2W2 en ambas regiones de 512 KiB.
- Selecciona una región únicamente si una sola contiene versión 22 o 23.
- Si ambas parecen partidas B2W2, o ninguna coincide, rechaza el archivo y pide exportar el SAV raw de 512 KiB. No intenta adivinar cuál es más reciente.
- Para DSV estándar, acepta los 512 KiB de datos más el footer de 122 bytes. Otros tamaños ampliados no reconocidos se rechazan.

Prueba sobre el SAV de referencia (solo lectura):
- Primera región: versión 23 (Black 2).
- Segunda región: byte de versión 255 (no es candidata B2W2).
- Resultado esperado: seleccionar la primera región de 512 KiB.
- SHA-256 del archivo completo: `d01bb62529f84038745d292b3a27bdcec985a994ebb436933149b747fcf787d8`.
- SHA-256 de la región normalizada: `16640d46ebfffca90e91249161fee9622a194a9dbf7ef9c71614da801749c973`.

Esta comprobación evita seleccionar silenciosamente una mitad no identificada, pero no sustituye la prueba con exportaciones de otros emuladores.


## Aclaración de estado y alcance

Las secciones anteriores registran hallazgos en orden de investigación; algunas frases de "pendiente" describen etapas anteriores y quedaron superadas por las extracciones posteriores documentadas en este mismo archivo. El estado vigente es el de **Estado actual**: los bancos españoles de las tres ROMs aportadas se compararon entrada por entrada y se confirmaron los nombres enumerados para el SAV de referencia. Esto no autoriza a generalizar compatibilidad a otras ROMs, idiomas, builds o aleatorizadores.

La interfaz y el flujo de importación aún requieren validación visual y autenticada. El archivo SAV de referencia se ha tratado en solo lectura; no se ha utilizado para modificar el guardado original ni para sobrescribir el snapshot existente de Supabase.
