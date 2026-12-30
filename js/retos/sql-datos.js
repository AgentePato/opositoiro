// Base de datos y ejercicios del taller de SQL. Se ejecutan en SQLite, dentro del navegador.
// `orden`: el orden de las filas importa. `tabla`: el ejercicio modifica datos y se compara esa consulta.
export const ESQUEMA = `
CREATE TABLE unidad (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT NOT NULL);
CREATE TABLE empleado (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, puesto TEXT NOT NULL, sueldo INTEGER NOT NULL,
  alta TEXT NOT NULL, id_unidad INTEGER REFERENCES unidad(id), id_jefe INTEGER REFERENCES empleado(id));
CREATE TABLE curso (id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, horas INTEGER NOT NULL, modalidad TEXT NOT NULL);
CREATE TABLE inscripcion (id_empleado INTEGER REFERENCES empleado(id), id_curso INTEGER REFERENCES curso(id), nota REAL,
  PRIMARY KEY (id_empleado, id_curso));
CREATE TABLE expediente (id INTEGER PRIMARY KEY, asunto TEXT NOT NULL, estado TEXT NOT NULL, abierto TEXT NOT NULL,
  cerrado TEXT, id_empleado INTEGER REFERENCES empleado(id));
INSERT INTO unidad VALUES (1,'Sistemas','Madrid'),(2,'Desarrollo','Madrid'),(3,'Soporte','Sevilla'),(4,'Redes','Valencia'),(5,'Archivo','Burgos');
INSERT INTO empleado VALUES
 (1,'Ana','Jefatura',42000,'2010-03-01',1,NULL),(2,'Bruno','Técnico',28000,'2018-09-15',1,1),(3,'Carla','Jefatura',41000,'2012-01-10',2,NULL),
 (4,'Diego','Programador',30000,'2019-05-20',2,3),(5,'Elena','Programador',32000,'2016-11-02',2,3),(6,'Farid','Técnico',26000,'2021-02-01',3,1),
 (7,'Gema','Técnico',27500,'2020-07-13',3,1),(8,'Hugo','Analista',35000,'2015-04-06',2,3),(9,'Irene','Técnico',29000,'2017-10-30',4,1),
 (10,'Jon','Becario',18000,'2025-09-01',NULL,3),(11,'Karim','Analista',36000,'2014-06-23',4,1),(12,'Lola','Técnico',28000,'2022-03-08',1,1);
INSERT INTO curso VALUES (1,'SQL avanzado',30,'online'),(2,'Ciberseguridad',40,'presencial'),(3,'Git y GitHub',15,'online'),(4,'Linux',35,'presencial'),(5,'Accesibilidad web',20,'online'),(6,'Protección de datos',10,'online');
INSERT INTO inscripcion VALUES (1,2,8.5),(2,2,6),(2,4,7.5),(4,1,9),(4,3,NULL),(5,1,7),(5,5,8),(6,4,4.5),(7,4,6.5),(8,1,9.5),(8,5,NULL),(9,2,7),(11,2,3.5),(12,4,8),(12,3,10),(4,5,6);
INSERT INTO expediente VALUES
 (1,'Alta de usuario','cerrado','2026-01-08','2026-01-10',2),(2,'Fallo de red','cerrado','2026-01-20','2026-02-03',9),(3,'Error en formulario','abierto','2026-02-11',NULL,4),
 (4,'Permisos de carpeta','cerrado','2026-02-15','2026-02-15',12),(5,'Migración de datos','abierto','2026-03-02',NULL,8),(6,'Corte de fibra','cerrado','2026-03-09','2026-03-12',11),
 (7,'Impresora sin red','abierto','2026-04-01',NULL,NULL),(8,'Informe mensual','cerrado','2026-04-05','2026-04-20',5),(9,'Copia fallida','abierto','2026-04-18',NULL,2),
 (10,'Certificado caducado','cerrado','2026-05-06','2026-05-07',9),(11,'Baja de usuario','cerrado','2026-05-21','2026-05-22',7),(12,'Página lenta','abierto','2026-06-10',NULL,8);
`;

export const TABLAS = [
  ["unidad", "id, nombre, ciudad"],
  ["empleado", "id, nombre, puesto, sueldo, alta, id_unidad, id_jefe"],
  ["curso", "id, titulo, horas, modalidad"],
  ["inscripcion", "id_empleado, id_curso, nota"],
  ["expediente", "id, asunto, estado, abierto, cerrado, id_empleado"],
];

const e = (id, nivel, tema, texto, sql, pista, extra = {}) => ({ id, nivel, tema, texto, sql, pista, ...extra });
export const EJERCICIOS = [
  e("s01", 1, "SELECT", "Muestra todas las columnas de la tabla `curso`.", "SELECT * FROM curso", "El asterisco significa «todas las columnas»."),
  e("s02", 1, "SELECT", "Muestra el nombre y el sueldo de todos los empleados.", "SELECT nombre, sueldo FROM empleado", "Separa las columnas con comas."),
  e("s03", 1, "WHERE", "Muestra el nombre de los empleados cuyo puesto es `Técnico`.", "SELECT nombre FROM empleado WHERE puesto = 'Técnico'", "En SQL los textos van entre comillas simples."),
  e("s04", 1, "WHERE", "Muestra el nombre y el sueldo de quienes ganan más de 29000.", "SELECT nombre, sueldo FROM empleado WHERE sueldo > 29000", "«Más de» no incluye el 29000."),
  e("s05", 1, "ORDER BY", "Muestra el título y las horas de los cursos, del más largo al más corto.", "SELECT titulo, horas FROM curso ORDER BY horas DESC", "ORDER BY ordena de menor a mayor si no le dices lo contrario.", { orden: true }),
  e("s06", 1, "DISTINCT", "Muestra los puestos que existen, sin repetir.", "SELECT DISTINCT puesto FROM empleado", "Hay una palabra que va justo después de SELECT."),
  e("s07", 1, "BETWEEN", "Muestra el nombre y el sueldo de quienes ganan entre 28000 y 32000, ambos incluidos.", "SELECT nombre, sueldo FROM empleado WHERE sueldo BETWEEN 28000 AND 32000", "BETWEEN incluye los dos extremos."),
  e("s08", 1, "IN", "Muestra el nombre y el puesto de quienes son `Analista` o `Programador`.", "SELECT nombre, puesto FROM empleado WHERE puesto IN ('Analista', 'Programador')", "IN recibe una lista entre paréntesis."),
  e("s09", 1, "NULL", "Muestra el asunto de los expedientes que todavía no tienen fecha de cierre.", "SELECT asunto FROM expediente WHERE cerrado IS NULL", "`= NULL` nunca se cumple. Hay otra forma."),
  e("s10", 1, "LIKE", "Muestra el asunto de los expedientes que contienen la palabra `usuario`.", "SELECT asunto FROM expediente WHERE asunto LIKE '%usuario%'", "El símbolo % vale por cualquier texto, incluso vacío."),
  e("s11", 1, "LIMIT", "Muestra el nombre de las tres personas que más ganan, de mayor a menor sueldo.", "SELECT nombre FROM empleado ORDER BY sueldo DESC LIMIT 3", "Ordena primero y recorta después.", { orden: true }),
  e("s12", 1, "Agregados", "¿Cuántos empleados hay? Devuelve un único número.", "SELECT COUNT(*) FROM empleado", "COUNT cuenta filas."),
  e("s13", 1, "Agregados", "Muestra el sueldo mínimo, el máximo y el medio, en ese orden.", "SELECT MIN(sueldo), MAX(sueldo), AVG(sueldo) FROM empleado", "Son tres funciones: MIN, MAX y AVG."),
  e("s14", 2, "GROUP BY", "Muestra cada puesto y cuántas personas lo ocupan.", "SELECT puesto, COUNT(*) FROM empleado GROUP BY puesto", "Agrupa por la columna que quieres ver una vez."),
  e("s15", 2, "GROUP BY", "Muestra cada estado de expediente y cuántos hay.", "SELECT estado, COUNT(*) FROM expediente GROUP BY estado", "Es la misma idea que contar por puesto."),
  e("s16", 2, "HAVING", "Muestra los puestos que ocupan más de dos personas, con su número.", "SELECT puesto, COUNT(*) FROM empleado GROUP BY puesto HAVING COUNT(*) > 2", "WHERE filtra filas; para filtrar grupos hay otra cláusula."),
  e("s17", 2, "JOIN", "Muestra el nombre de cada empleado con el nombre de su unidad. Quien no tenga unidad no aparece.", "SELECT e.nombre, u.nombre FROM empleado e JOIN unidad u ON u.id = e.id_unidad", "Une `empleado.id_unidad` con `unidad.id`."),
  e("s18", 2, "LEFT JOIN", "Muestra el nombre de todos los empleados con el nombre de su unidad, también de quien no tiene.", "SELECT e.nombre, u.nombre FROM empleado e LEFT JOIN unidad u ON u.id = e.id_unidad", "Necesitas conservar todas las filas de la izquierda."),
  e("s19", 2, "JOIN", "Muestra el nombre de quienes trabajan en Madrid.", "SELECT e.nombre FROM empleado e JOIN unidad u ON u.id = e.id_unidad WHERE u.ciudad = 'Madrid'", "La ciudad está en la tabla `unidad`."),
  e("s20", 2, "LEFT JOIN", "Muestra el nombre de las unidades que no tienen ningún empleado.", "SELECT u.nombre FROM unidad u LEFT JOIN empleado e ON e.id_unidad = u.id WHERE e.id IS NULL", "Tras un LEFT JOIN, lo que no casa queda a NULL."),
  e("s21", 2, "Agregados", "Muestra cada unidad (nombre) y cuántos empleados tiene, incluidas las que tienen 0.", "SELECT u.nombre, COUNT(e.id) FROM unidad u LEFT JOIN empleado e ON e.id_unidad = u.id GROUP BY u.id, u.nombre", "Con COUNT(*) una unidad vacía contaría 1."),
  e("s22", 2, "Subconsulta", "Muestra el nombre y el sueldo de quienes ganan más que la media.", "SELECT nombre, sueldo FROM empleado WHERE sueldo > (SELECT AVG(sueldo) FROM empleado)", "No se puede usar AVG en un WHERE, pero sí una subconsulta."),
  e("s23", 2, "N:M", "Muestra el nombre del empleado y el título del curso de cada inscripción.", "SELECT e.nombre, c.titulo FROM inscripcion i JOIN empleado e ON e.id = i.id_empleado JOIN curso c ON c.id = i.id_curso", "La tabla `inscripcion` está en medio: hacen falta dos JOIN."),
  e("s24", 2, "N:M", "Muestra el nombre de quienes están inscritos en `Linux`.", "SELECT e.nombre FROM empleado e JOIN inscripcion i ON i.id_empleado = e.id JOIN curso c ON c.id = i.id_curso WHERE c.titulo = 'Linux'", "Parte del ejercicio anterior y añade un filtro."),
  e("s25", 2, "Agregados", "Muestra el título de cada curso con inscripciones y su nota media.", "SELECT c.titulo, AVG(i.nota) FROM curso c JOIN inscripcion i ON i.id_curso = c.id GROUP BY c.id, c.titulo", "AVG ignora las notas a NULL."),
  e("s26", 2, "NOT EXISTS", "Muestra el título de los cursos en los que no se ha inscrito nadie.", "SELECT titulo FROM curso c WHERE NOT EXISTS (SELECT 1 FROM inscripcion i WHERE i.id_curso = c.id)", "Vale NOT EXISTS, NOT IN o un LEFT JOIN con IS NULL."),
  e("s27", 2, "COUNT", "En una fila: cuántas inscripciones hay y cuántas tienen nota.", "SELECT COUNT(*), COUNT(nota) FROM inscripcion", "COUNT(columna) no cuenta los nulos."),
  e("s28", 2, "COALESCE", "Muestra el asunto y la fecha de cierre; si no la tiene, el texto `pendiente`.", "SELECT asunto, COALESCE(cerrado, 'pendiente') FROM expediente", "COALESCE devuelve el primer valor que no es nulo."),
  e("s29", 2, "CASE", "Muestra el nombre y `alto` si el sueldo es de 35000 o más, o `normal` en otro caso.", "SELECT nombre, CASE WHEN sueldo >= 35000 THEN 'alto' ELSE 'normal' END FROM empleado", "CASE WHEN condición THEN valor ELSE otro END."),
  e("s30", 2, "UNION", "Muestra en una sola columna los nombres de las unidades y los títulos de los cursos.", "SELECT nombre FROM unidad UNION SELECT titulo FROM curso", "Las dos consultas deben tener el mismo número de columnas."),
  e("s31", 3, "Autounión", "Muestra el nombre de cada empleado con el de su jefe. Quien no tiene jefe no aparece.", "SELECT e.nombre, j.nombre FROM empleado e JOIN empleado j ON j.id = e.id_jefe", "Usa la misma tabla dos veces, con alias distintos."),
  e("s32", 3, "Correlacionada", "Muestra el nombre y el puesto de quien más gana en cada puesto.", "SELECT nombre, puesto FROM empleado e WHERE sueldo = (SELECT MAX(sueldo) FROM empleado x WHERE x.puesto = e.puesto)", "La subconsulta puede mirar el puesto de la fila de fuera."),
  e("s33", 3, "HAVING", "Muestra el nombre de los empleados con más de un expediente y cuántos tienen.", "SELECT e.nombre, COUNT(*) FROM empleado e JOIN expediente x ON x.id_empleado = e.id GROUP BY e.id, e.nombre HAVING COUNT(*) > 1", "Une, agrupa y filtra los grupos."),
  e("s34", 3, "Ventana", "Muestra el nombre, el sueldo y su puesto en la clasificación de sueldos con RANK, de mayor a menor.", "SELECT nombre, sueldo, RANK() OVER (ORDER BY sueldo DESC) FROM empleado", "RANK() OVER (ORDER BY …). Los empates comparten número."),
  e("s35", 3, "WITH", "Con una CTE o como prefieras: nombre de las unidades cuyo sueldo medio supera los 30000.", "WITH m AS (SELECT id_unidad, AVG(sueldo) AS media FROM empleado GROUP BY id_unidad) SELECT u.nombre FROM unidad u JOIN m ON m.id_unidad = u.id WHERE m.media > 30000", "Calcula la media por unidad y luego únela con `unidad`."),
  e("s36", 3, "Fechas", "Muestra el asunto de los expedientes abiertos en marzo de 2026.", "SELECT asunto FROM expediente WHERE abierto BETWEEN '2026-03-01' AND '2026-03-31'", "Las fechas ISO (AAAA-MM-DD) se comparan bien como texto."),
  e("s37", 1, "INSERT", "Añade la unidad 6, `Seguridad`, de `Bilbao`.", "INSERT INTO unidad (id, nombre, ciudad) VALUES (6, 'Seguridad', 'Bilbao')", "INSERT INTO tabla (columnas) VALUES (valores).", { tabla: "SELECT * FROM unidad" }),
  e("s38", 2, "UPDATE", "Sube 1000 el sueldo de todos los técnicos.", "UPDATE empleado SET sueldo = sueldo + 1000 WHERE puesto = 'Técnico'", "Sin WHERE subirías el sueldo a todo el mundo.", { tabla: "SELECT id, sueldo FROM empleado" }),
  e("s39", 2, "DELETE", "Borra las inscripciones que no tienen nota.", "DELETE FROM inscripcion WHERE nota IS NULL", "Fíjate en cómo se comprueba un nulo.", { tabla: "SELECT * FROM inscripcion" }),
  e("s40", 3, "UPDATE", "Cierra con fecha `2026-07-01` y estado `cerrado` todos los expedientes abiertos que tienen a alguien asignado.", "UPDATE expediente SET estado = 'cerrado', cerrado = '2026-07-01' WHERE estado = 'abierto' AND id_empleado IS NOT NULL", "Puedes cambiar varias columnas separándolas con comas.", { tabla: "SELECT * FROM expediente" }),
  e("s41", 2, "ALTER TABLE", "Añade a `empleado` una columna de texto llamada `email`.", "ALTER TABLE empleado ADD COLUMN email TEXT", "ALTER TABLE tabla ADD COLUMN …", { tabla: "SELECT name, type FROM pragma_table_info('empleado')" }),
  e("s42", 3, "CREATE VIEW", "Crea la vista `madrid` con el nombre de los empleados que trabajan en Madrid.", "CREATE VIEW madrid AS SELECT e.nombre FROM empleado e JOIN unidad u ON u.id = e.id_unidad WHERE u.ciudad = 'Madrid'", "CREATE VIEW nombre AS seguido de la consulta.", { tabla: "SELECT * FROM madrid" }),
  e("s43", 3, "División", "Muestra el nombre de quienes han hecho todos los cursos presenciales.", "SELECT e.nombre FROM empleado e WHERE NOT EXISTS (SELECT 1 FROM curso c WHERE c.modalidad = 'presencial' AND NOT EXISTS (SELECT 1 FROM inscripcion i WHERE i.id_curso = c.id AND i.id_empleado = e.id))", "Dicho de otro modo: no existe ningún curso presencial que les falte."),
  e("s44", 3, "HAVING", "Muestra cada modalidad y el total de horas de sus cursos, solo si pasa de 70 horas.", "SELECT modalidad, SUM(horas) FROM curso GROUP BY modalidad HAVING SUM(horas) > 70", "Suma por grupo y filtra con HAVING."),
];
