// Líneas en su orden correcto. `libres`: grupos de líneas seguidas que valen en cualquier orden entre sí.
const f = (id, lenguaje, titulo, codigo, nota, libres = []) => ({ id, lenguaje, titulo, lineas: codigo.replace(/^\n/, "").split("\n"), nota, libres });

export function bienOrdenado(fragmento, lineas) {
  const normal = (l) => {
    const r = [...l];
    for (const g of fragmento.libres) r.splice(g[0], g.length, ...r.slice(g[0], g[0] + g.length).sort());
    return r.join("\n");
  };
  return lineas.length === fragmento.lineas.length && normal(lineas) === normal(fragmento.lineas);
}
export const FRAGMENTOS = [
  f("o01", "SQL", "Una consulta con todas sus cláusulas", `
SELECT u.nombre, COUNT(*) AS total
FROM empleado e
JOIN unidad u ON u.id = e.id_unidad
WHERE e.sueldo > 20000
GROUP BY u.nombre
HAVING COUNT(*) > 3
ORDER BY total DESC`, "Se escribe SELECT, FROM, JOIN, WHERE, GROUP BY, HAVING y ORDER BY."),
  f("o02", "SQL", "Una transferencia entre cuentas segura", `
BEGIN TRANSACTION;
UPDATE cuenta SET saldo = saldo - 100 WHERE id = 1; -- retirar
UPDATE cuenta SET saldo = saldo + 100 WHERE id = 2; -- después, ingresar
COMMIT;`, "O se hacen los dos cambios o ninguno: es la atomicidad."),
  f("o03", "SQL", "Un cursor de PL/SQL", `
DECLARE
  CURSOR c IS SELECT nombre FROM empleado;
  v_nombre empleado.nombre%TYPE;
BEGIN
  OPEN c;
  LOOP
    FETCH c INTO v_nombre;
    EXIT WHEN c%NOTFOUND;
    DBMS_OUTPUT.PUT_LINE(v_nombre);
  END LOOP;
  CLOSE c;
END;`, "Abrir, leer, comprobar si quedan filas, usar y cerrar.", [[1, 2]]),
  f("o04", "SQL", "Un disparador que guarda el sueldo anterior", `
CREATE TRIGGER historico_sueldo
AFTER UPDATE ON empleado
FOR EACH ROW
WHEN (OLD.sueldo <> NEW.sueldo)
BEGIN
  INSERT INTO historico VALUES (OLD.id, OLD.sueldo);
END;`, "Nombre, momento y evento, tabla, nivel de fila, condición y cuerpo."),
  f("o05", "JavaScript", "Pedir datos a una API con async/await", `
async function cargar() {
  const respuesta = await fetch("/api/salas");
  if (!respuesta.ok) throw new Error(respuesta.status);
  const salas = await respuesta.json();
  return salas;
}`, "fetch no falla con un 404: hay que mirar respuesta.ok antes de leer el JSON."),
  f("o06", "JavaScript", "Una promesa con then, catch y finally", `
fetch("/api/salas")
  .then((r) => r.json())
  .then((salas) => pintar(salas))
  .catch((error) => avisar(error))
  .finally(() => ocultarCarga());`, "Cada then recibe lo que devuelve el anterior. finally va al final."),
  f("o07", "Python", "Búsqueda binaria", `
def buscar(lista, x):
    izq, der = 0, len(lista) - 1
    while izq <= der:
        medio = (izq + der) // 2
        if lista[medio] == x:
            return medio
        elif lista[medio] < x:
            izq = medio + 1
        else:
            der = medio - 1
    return -1`, "Se descarta la mitad en cada vuelta: O(log n). Necesita la lista ordenada."),
  f("o08", "Python", "Leer un fichero línea a línea y cerrarlo solo", `
total = 0
with open("datos.txt") as fichero:
    for linea in fichero:
        total += len(linea)
print(total)`, "with cierra el fichero aunque haya un error."),
  f("o09", "Python", "Factorial recursivo", `
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)
print(factorial(5))`, "Sin el caso base, la recursión no terminaría."),
  f("o10", "Java", "Consulta con JDBC y parámetros", `
String sql = "SELECT nombre FROM empleado WHERE id = ?";
try (PreparedStatement ps = con.prepareStatement(sql)) {
  ps.setInt(1, id);
  ResultSet rs = ps.executeQuery();
  while (rs.next()) {
    System.out.println(rs.getString("nombre"));
  }
}`, "Preparar, asignar parámetros, ejecutar y recorrer. El parámetro evita la inyección SQL."),
  f("o11", "Java", "Singleton con creación diferida", `
public class Config {
  private static Config instancia;
  private Config() { }
  public static Config obtener() {
    if (instancia == null) {
      instancia = new Config();
    }
    return instancia;
  }
}`, "Atributo estático, constructor privado y método de acceso. Así escrito no es seguro con varios hilos.", [[1, 2]]),
  f("o12", "Java", "Un controlador REST de Spring", `
@RestController
@RequestMapping("/salas")
public class SalaController {
  @GetMapping("/{id}")
  public Sala ver(@PathVariable Long id) {
    return servicio.buscar(id);
  }
}`, "Las anotaciones van encima de lo que anotan: la clase y el método.", [[0, 1]]),
  f("o13", "C#", "Leer una API de forma asíncrona", `
public async Task<string> LeerAsync(string url)
{
    using var cliente = new HttpClient();
    var respuesta = await cliente.GetAsync(url);
    respuesta.EnsureSuccessStatusCode();
    return await respuesta.Content.ReadAsStringAsync();
}`, "Un método async devuelve Task<T>. using libera el cliente al salir."),
  f("o14", "PowerShell", "Guardar en CSV los cinco procesos que más memoria usan", `
Get-Process |
  Sort-Object WorkingSet -Descending |
  Select-Object -First 5 Name, WorkingSet |
  Export-Csv procesos.csv -NoTypeInformation`, "Obtener, ordenar, recortar y exportar. Si recortas antes de ordenar, salen cinco cualesquiera."),
  f("o15", "PowerShell", "Crear usuarios de Active Directory desde un CSV", `
Import-Module ActiveDirectory
$usuarios = Import-Csv .\\altas.csv
foreach ($u in $usuarios) {
  $clave = ConvertTo-SecureString $u.Clave -AsPlainText -Force
  New-ADUser -Name $u.Nombre -AccountPassword $clave -Enabled $true
}`, "La contraseña se convierte en cadena segura antes de crear la cuenta."),
  f("o16", "PowerShell", "Reiniciar un servicio solo si está parado", `
$s = Get-Service -Name Spooler
if ($s.Status -ne 'Running') {
  Start-Service -Name Spooler
  Write-Output 'Iniciado'
} else {
  Write-Output 'Ya estaba en marcha'
}`, "-ne significa «distinto de»."),
  f("o17", "Bash", "Copia de seguridad con comprobación", `
#!/bin/bash
origen="$1"
if [ ! -d "$origen" ]; then
  echo "No existe $origen" >&2
  exit 1
fi
tar -czf copia.tar.gz "$origen" && echo "Hecho"`, "Primero se valida el parámetro. exit 1 indica error."),
  f("o18", "Docker", "Dockerfile de una aplicación Node", `
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
CMD ["node", "servidor.js"]`, "Las dependencias se copian e instalan antes que el código para aprovechar la caché de capas."),
  f("o19", "HTML", "Esqueleto de una página", `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Sede</title>
</head>
<body>
  <main>Contenido</main>
</body>
</html>`, "El DOCTYPE va lo primero. El charset debe aparecer cuanto antes en head.", [[3, 4]]),
  f("o20", "HTML", "Una tabla accesible", `
<table>
  <caption>Plazas por turno</caption>
  <thead>
    <tr><th scope="col">Turno</th><th scope="col">Plazas</th></tr>
  </thead>
  <tbody>
    <tr><td>Libre</td><td>1103</td></tr>
  </tbody>
</table>`, "caption es el primer hijo de table. scope relaciona cada cabecera con sus celdas."),
  f("o21", "XML", "Un documento XML con espacio de nombres", `
<?xml version="1.0" encoding="UTF-8"?>
<exp:expediente xmlns:exp="http://ejemplo.es/exp">
  <exp:interesado>
    <exp:nif>00000000T</exp:nif>
  </exp:interesado>
</exp:expediente>`, "La declaración va lo primero y todo se cierra en orden inverso al de apertura."),
  f("o22", "Git", "Proponer un cambio con una rama", `
git clone https://ejemplo.es/r.git
cd r
git switch -c arreglo
git add app.js
git commit -m "Corrige el cálculo"
git push -u origin arreglo
# y, por último, se abre la pull request`, "Clonar, entrar, crear la rama, preparar, confirmar y subir."),
  f("o23", "Cisco IOS", "Crear una VLAN y asignarle un puerto", `
enable
configure terminal
vlan 20
name Voz
interface gigabitEthernet 0/5
switchport mode access
switchport access vlan 20
end
copy running-config startup-config`, "Modo privilegiado, configuración, VLAN, interfaz, salir y guardar.", [[5, 6]]),
  f("o24", "Linux", "Ampliar un volumen lógico con un disco nuevo", `
pvcreate /dev/sdb
vgextend datos /dev/sdb
lvextend -L +50G /dev/datos/var
xfs_growfs /var`, "Volumen físico, grupo, volumen lógico y sistema de ficheros, en ese orden."),
  f("o25", "Kubernetes", "Un Pod mínimo en YAML", `
apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: nginx
      image: nginx:1.27`, "Se escribe en el orden habitual: versión, tipo, metadatos y especificación.", [[0, 1]]),
  f("o26", "CSS", "Diseño adaptable, primero el móvil", `
.rejilla {
  display: grid;
  grid-template-columns: 1fr;
}
@media (min-width: 48rem) {
  .rejilla {
    grid-template-columns: repeat(3, 1fr);
  }
}`, "La regla base es la del móvil; la consulta de medios la amplía después."),
];
