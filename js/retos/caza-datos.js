// Una sola línea está mal. `mala` cuenta desde 0.
const f = (id, lenguaje, texto, codigo, mala, arreglo, nota) => ({ id, lenguaje, texto, lineas: codigo.replace(/^\n/, "").split("\n"), mala, arreglo, nota });
export const FALLOS = [
  f("c01", "SQL", "Debe listar los puestos con más de dos personas.", `
SELECT puesto, COUNT(*)
FROM empleado
WHERE COUNT(*) > 2
GROUP BY puesto;`, 2, "GROUP BY puesto HAVING COUNT(*) > 2", "WHERE no admite agregados: los grupos se filtran con HAVING."),
  f("c02", "SQL", "Debe listar los expedientes sin cerrar.", `
SELECT id, asunto
FROM expediente
WHERE cerrado = NULL
ORDER BY id;`, 2, "WHERE cerrado IS NULL", "Comparar con = NULL nunca es verdadero."),
  f("c03", "SQL", "Debe contar los empleados de cada unidad, con 0 en las vacías.", `
SELECT u.nombre,
  COUNT(*)
FROM unidad u
LEFT JOIN empleado e ON e.id_unidad = u.id
GROUP BY u.nombre;`, 1, "COUNT(e.id)", "COUNT(*) cuenta la fila de nulos y da 1 en las unidades vacías."),
  f("c04", "SQL", "Debe mostrar todas las unidades y, si los hay, sus analistas.", `
SELECT u.nombre, e.nombre
FROM unidad u
LEFT JOIN empleado e ON e.id_unidad = u.id
WHERE e.puesto = 'Analista';`, 3, "AND e.puesto = 'Analista' (dentro del ON)", "El WHERE descarta las filas a NULL y convierte el LEFT JOIN en INNER JOIN."),
  f("c05", "SQL", "Debe crear una tabla intermedia entre alumnos y cursos.", `
CREATE TABLE matricula (
  id_alumno INT PRIMARY KEY,
  id_curso INT NOT NULL,
  FOREIGN KEY (id_alumno) REFERENCES alumno(id),
  FOREIGN KEY (id_curso) REFERENCES curso(id)
);`, 1, "id_alumno INT NOT NULL, y PRIMARY KEY (id_alumno, id_curso)", "Así cada alumno solo podría tener una matrícula: la clave debe ser compuesta."),
  f("c06", "Java", "Debe buscar un usuario sin riesgo de inyección SQL.", `
String sql = "SELECT * FROM usuario WHERE nombre = '" + nombre + "'";
PreparedStatement ps = con.prepareStatement(sql);
ResultSet rs = ps.executeQuery();
return rs.next();`, 0, `"SELECT * FROM usuario WHERE nombre = ?"`, "Usar PreparedStatement no protege si el valor se concatena en el texto."),
  f("c07", "Java", "Debe saludar solo a Ana.", `
String nombre = leerNombre();
if (nombre == "Ana") {
  System.out.println("Hola, Ana");
}`, 1, `if ("Ana".equals(nombre)) {`, "== compara referencias, no el contenido."),
  f("c08", "Java", "Debe recorrer toda la lista sin salirse.", `
int[] v = {4, 8, 15};
int suma = 0;
for (int i = 0; i <= v.length; i++) {
  suma += v[i];
}`, 2, "i < v.length", "El último índice es length − 1: con <= salta ArrayIndexOutOfBoundsException."),
  f("c09", "Java", "Debe capturar primero el error más concreto.", `
try {
  leerFichero();
} catch (Exception e) {
  registrar(e);
} catch (IOException e) {
  reintentar();
}`, 4, "catch (IOException e) debe ir antes que catch (Exception e)", "No compila: Exception ya captura IOException, y ese catch es inalcanzable."),
  f("c10", "JavaScript", "Debe avisar cuando el servidor devuelva un error 500.", `
try {
  const r = await fetch("/api/salas");
  pintar(await r.json());
} catch (e) {
  avisar("Fallo del servidor");
}`, 2, `if (!r.ok) throw new Error(r.status); antes de leer el JSON`, "fetch solo falla por problemas de red: un 500 se da por bueno si no se comprueba r.ok."),
  f("c11", "JavaScript", "Debe mostrar el comentario de un usuario sin riesgo de XSS.", `
const caja = document.querySelector("#comentario");
const texto = datos.comentario;
caja.innerHTML = texto;
caja.hidden = false;`, 2, "caja.textContent = texto;", "innerHTML interpretaría las etiquetas que haya escrito el usuario."),
  f("c12", "JavaScript", "Debe esperar a tener los datos.", `
async function cargar() {
  const r = await fetch("/api/salas");
  const salas = r.json();
  return salas.length;
}`, 2, "const salas = await r.json();", "json() devuelve una promesa: sin await, length es undefined."),
  f("c13", "JavaScript", "Debe ordenar de menor a mayor.", `
const notas = [7, 10, 5];
notas.sort();
console.log(notas);`, 1, "notas.sort((a, b) => a - b);", "Sin comparador ordena como texto y el 10 queda el primero."),
  f("c14", "Python", "Debe devolver la media, o 0 si la lista está vacía.", `
def media(notas):
    if len(notas) = 0:
        return 0
    return sum(notas) / len(notas)`, 1, "if len(notas) == 0:", "Un solo = asigna; para comparar se usa ==."),
  f("c15", "Python", "Debe quitar los números negativos.", `
def limpiar(nums):
    for n in nums:
        if n < 0:
            nums.remove(n)
    return nums`, 1, "for n in list(nums):  (o crear una lista nueva)", "Borrar mientras se recorre la misma lista hace que se salten elementos."),
  f("c16", "Bash", "Debe borrar los ficheros temporales de la carpeta indicada.", `
#!/bin/bash
carpeta="$1"
cd "$carpeta"
rm -f *.tmp`, 2, `cd "$carpeta" || exit 1`, "Si cd falla, rm se ejecuta en el directorio actual."),
  f("c17", "Bash", "Debe avisar si no hay parámetros.", `
#!/bin/bash
if [ $# = -eq 0 ]; then
  echo "Falta el nombre"
  exit 1
fi`, 1, "if [ $# -eq 0 ]; then", "Sobra el =: los números se comparan con -eq."),
  f("c18", "PowerShell", "Debe mostrar los servicios parados.", `
$lista = Get-Service
foreach ($s in $lista) {
  if ($s.Status = 'Stopped') {
    Write-Output $s.Name
  }
}`, 2, "if ($s.Status -eq 'Stopped') {", "En PowerShell = asigna. Se compara con -eq."),
  f("c19", "PowerShell", "Debe copiar una carpeta entera.", `
$origen = 'C:\\Datos'
$destino = 'D:\\Copia'
if (Test-Path $origen) {
  Copy-Item -Path $origen -Destination $destino -Recursive
}`, 3, "Copy-Item -Path $origen -Destination $destino -Recurse", "El parámetro es -Recurse. Salió así en el examen oficial de 2025."),
  f("c20", "Docker", "Debe aprovechar la caché de dependencias.", `
FROM node:22-alpine
WORKDIR /app
COPY . .
RUN npm ci
CMD ["node", "servidor.js"]`, 2, "COPY package*.json ./ y, tras npm ci, COPY . .", "Copiando todo antes, cualquier cambio de código obliga a reinstalar las dependencias."),
  f("c21", "HTML", "Debe tener un campo accesible.", `
<form>
  <label for="correo">Correo</label>
  <input type="email" name="correo">
  <button>Enviar</button>
</form>`, 2, `<input type="email" id="correo" name="correo">`, "El for del label busca un id, no un name."),
  f("c22", "HTML", "Debe describir la imagen a quien no la ve.", `
<figure>
  <img src="plano.png" title="plano.png">
  <figcaption>Plano de la sede</figcaption>
</figure>`, 1, `<img src="plano.png" alt="La entrada está en la calle Mayor">`, "Falta alt. title no lo sustituye."),
  f("c23", "XML", "Debe estar bien formado.", `
<?xml version="1.0" encoding="UTF-8"?>
<empleado>
  <nombre>Ana</Nombre>
  <puesto>TIC</puesto>
</empleado>`, 2, "<nombre>Ana</nombre>", "XML distingue mayúsculas: la etiqueta de cierre debe ser idéntica."),
  f("c24", "Cisco IOS", "Debe unir dos conmutadores que llevan varias VLAN.", `
interface gigabitEthernet 0/1
description Enlace con el central
switchport mode access
no shutdown`, 2, "switchport mode trunk", "Un puerto de acceso solo lleva una VLAN. Entre conmutadores se usa un troncal 802.1Q."),
  f("c25", "Cisco IOS", "Debe denegar Telnet y permitir el resto.", `
access-list 101 permit ip any any
access-list 101 deny tcp any any eq 23
interface gigabitEthernet 0/0
ip access-group 101 in`, 0, "El permit ip any any va después del deny", "Las ACL se leen de arriba abajo y paran en la primera coincidencia: el deny no llega a usarse."),
  f("c26", "C#", "Debe esperar el resultado sin bloquear el hilo.", `
public async Task<int> ContarAsync()
{
    var lista = repo.ListarAsync().Result;
    return lista.Count;
}`, 2, "var lista = await repo.ListarAsync();", ".Result bloquea el hilo y puede provocar un interbloqueo."),
  f("c27", "CSS", "Debe conservar visible el foco del teclado.", `
.boton {
  padding: .75rem 1rem;
  outline: none;
  border-radius: 8px;
}`, 2, "Quitar esa línea, o definir un estilo propio con :focus-visible", "Sin indicador de foco se incumple el criterio 2.4.7 de las WCAG."),
  f("c28", "JSON", "Debe ser un JSON válido.", `
{
  "nombre": "Sala 1",
  "aforo": 20,
  'activa': true
}`, 3, `"activa": true`, "En JSON las claves y los textos llevan siempre comillas dobles."),
];
