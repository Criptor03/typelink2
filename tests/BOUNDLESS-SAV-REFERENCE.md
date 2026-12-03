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

## Estado
La estructura de guardado B2W2 y los resultados de equipo/cajas de esta muestra están identificados. La resolución de los datos personalizados de Boundless y la validación visual de las cuatro fichas siguen pendientes. Esta referencia no equivale a una prueba integral aprobada.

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
