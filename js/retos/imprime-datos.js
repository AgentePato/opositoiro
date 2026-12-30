// ¿Qué imprime? Los programas de JavaScript, Python y Bash se ejecutan en las pruebas para comprobar la salida.
const p = (id, lenguaje, codigo, salida, malas, nota) => ({ id, lenguaje, codigo: codigo.replace(/^\n/, ""), salida, malas, nota });
export const PROGRAMAS = [
  p("j01", "JavaScript", `
console.log("5" + 3);
console.log("5" - 3);`, "53\n2", ["8\n2", "53\n53", "8\nNaN"], "Con +, si hay un texto se concatena. Con −, se convierte a número."),
  p("j02", "JavaScript", `
console.log(0 == "");
console.log(0 === "");`, "true\nfalse", ["true\ntrue", "false\nfalse", "false\ntrue"], "== convierte tipos antes de comparar; === no."),
  p("j03", "JavaScript", `
console.log(typeof null);
console.log(typeof undefined);`, "object\nundefined", ["null\nundefined", "object\nobject", "undefined\nundefined"], "typeof null devuelve «object» por un error histórico que se mantiene."),
  p("j04", "JavaScript", `
const a = [1, 2, 3];
const b = a;
b.push(4);
console.log(a.length);`, "4", ["3", "1", "undefined"], "a y b apuntan a la misma lista."),
  p("j05", "JavaScript", `
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}`, "3\n3\n3", ["0\n1\n2", "1\n2\n3", "0\n0\n0"], "var tiene un único i para todo el bucle. Con let saldría 0, 1, 2."),
  p("j06", "JavaScript", `
console.log("A");
Promise.resolve().then(() => console.log("B"));
setTimeout(() => console.log("C"), 0);
console.log("D");`, "A\nD\nB\nC", ["A\nB\nC\nD", "A\nD\nC\nB", "A\nB\nD\nC"], "Primero lo síncrono, después las promesas (microtareas) y al final los temporizadores."),
  p("j07", "JavaScript", `
const n = [3, 10, 2];
n.sort();
console.log(n.join());`, "10,2,3", ["2,3,10", "3,10,2", "10,3,2"], "Sin función de comparación, sort ordena como texto."),
  p("j08", "JavaScript", `
const r = [1, 2, 3, 4]
  .filter((x) => x % 2 === 0)
  .map((x) => x * x);
console.log(r.join());`, "4,16", ["1,9", "2,4", "1,4,9,16"], "filter deja 2 y 4; map los eleva al cuadrado."),
  p("j09", "JavaScript", `
console.log(0.1 + 0.2 === 0.3);`, "false", ["true", "NaN", "undefined"], "En coma flotante binaria la suma da 0.30000000000000004."),
  p("j10", "JavaScript", `
let x = 5;
console.log(x++);
console.log(++x);`, "5\n7", ["5\n6", "6\n7", "6\n6"], "x++ devuelve el valor antes de sumar; ++x, después."),
  p("j11", "JavaScript", `
const r = [1, 2, 3].reduce((a, x) => a + x, 10);
console.log(r);`, "16", ["6", "10", "60"], "El 10 es el valor inicial del acumulador."),
  p("j12", "JavaScript", `
console.log(null ?? "a");
console.log(0 ?? "a");
console.log(0 || "a");`, "a\n0\na", ["a\na\na", "null\n0\n0", "a\n0\n0"], "?? solo salta con null y undefined; ||, con cualquier valor falso."),
  p("j13", "JavaScript", `
const { a, ...resto } = { a: 1, b: 2, c: 3 };
console.log(Object.keys(resto).join());`, "b,c", ["a", "a,b,c", "2,3"], "resto recoge las propiedades no extraídas."),
  p("j14", "JavaScript", `
function contador() {
  let n = 0;
  return () => ++n;
}
const c = contador();
c();
console.log(c());`, "2", ["1", "0", "undefined"], "La clausura conserva n entre llamadas."),
  p("j15", "JavaScript", `
const a = { v: 1 };
const b = { ...a };
b.v = 2;
console.log(a.v);`, "1", ["2", "undefined", "3"], "El operador de propagación crea un objeto nuevo (copia superficial)."),
  p("j16", "JavaScript", `
const s = new Set([1, 1, 2, 3, 3]);
console.log(s.size);`, "3", ["5", "2", "1"], "Un Set no guarda repetidos."),
  p("j17", "JavaScript", `
try {
  JSON.parse("{'a': 1}");
  console.log("bien");
} catch {
  console.log("error");
} finally {
  console.log("fin");
}`, "error\nfin", ["bien\nfin", "error", "bien"], "JSON exige comillas dobles. finally se ejecuta siempre."),
  p("j18", "JavaScript", `
switch (2) {
  case 1: console.log("uno");
  case 2: console.log("dos");
  case 3: console.log("tres");
}`, "dos\ntres", ["dos", "uno\ndos\ntres", "tres"], "Sin break, la ejecución sigue en el caso siguiente."),
  p("y01", "Python", `
print(7 // 2, 7 % 2, 2 ** 3)`, "3 1 8", ["3.5 1 8", "3 1 6", "4 1 8"], "// es división entera, % el resto y ** la potencia."),
  p("y02", "Python", `
print(-7 // 2)`, "-4", ["-3", "-3.5", "3"], "// redondea hacia menos infinito, no hacia cero."),
  p("y03", "Python", `
a = [1, 2, 3]
b = a[:]
b.append(4)
print(len(a), len(b))`, "3 4", ["4 4", "3 3", "4 3"], "a[:] hace una copia de la lista."),
  p("y04", "Python", `
def f(x, l=[]):
    l.append(x)
    return l
f(1)
print(f(2))`, "[1, 2]", ["[2]", "[1]", "[]"], "El valor por defecto se crea una sola vez y se comparte entre llamadas."),
  p("y05", "Python", `
s = "administracion"
print(s[0:3], s[-3:])`, "adm ion", ["admi ion", "adm cio", "dmi ion"], "El final del corte no se incluye. Los negativos cuentan desde el final."),
  p("y06", "Python", `
print([x * x for x in range(5) if x % 2])`, "[1, 9]", ["[0, 4, 16]", "[1, 9, 25]", "[1, 3]"], "x % 2 es verdadero para los impares: 1 y 3."),
  p("y07", "Python", `
print("3" * 2)`, "33", ["6", "32", "3 3"], "Multiplicar un texto lo repite."),
  p("y08", "Python", `
d = {"a": 1}
print(d.get("b", 0), "b" in d)`, "0 False", ["None False", "0 True", "1 False"], "get devuelve el valor por defecto y no crea la clave."),
  p("y09", "Python", `
for i in range(2, 9, 3):
    print(i, end=" ")`, "2 5 8", ["2 5", "2 3 4 5 6 7 8", "3 6 9"], "range(inicio, fin, paso) no incluye el fin: 2, 5, 8."),
  p("y10", "Python", `
def h(n):
    return 1 if n <= 1 else n * h(n - 1)
print(h(5))`, "120", ["15", "24", "720"], "Es el factorial: 5 · 4 · 3 · 2 · 1."),
  p("y11", "Python", `
a, b = 1, 2
a, b = b, a + b
print(a, b)`, "2 3", ["2 4", "2 2", "1 3"], "La parte derecha se evalúa entera antes de asignar."),
  p("y12", "Python", `
try:
    print(1 / 0)
except ZeroDivisionError:
    print("cero")
else:
    print("bien")
finally:
    print("fin")`, "cero\nfin", ["cero\nbien\nfin", "bien\nfin", "cero"], "else solo se ejecuta si no hubo excepción."),
  p("y13", "Python", `
print(bool([]), bool("0"), bool(0))`, "False True False", ["False False False", "True True False", "True False False"], "«0» es un texto no vacío, así que es verdadero."),
  p("y14", "Python", `
print(len({1, 2, 2, 3}), (1, 2) + (3,))`, "3 (1, 2, 3)", ["4 (1, 2, 3)", "3 (4, 2)", "3 [1, 2, 3]"], "Las llaves crean un conjunto; sumar tuplas las concatena."),
  p("y15", "Python", `
x = 10
def f():
    x = 5
f()
print(x)`, "10", ["5", "None", "15"], "La x de dentro es local. Para cambiar la de fuera haría falta global."),
  p("b01", "Bash", `
a=5
b=3
echo $((a % b))`, "2", ["1", "5 % 3", "1.6"], "$(( )) hace aritmética entera; % es el resto."),
  p("b02", "Bash", `
x=hola
echo '$x' "$x"`, "$x hola", ["hola hola", "$x $x", "hola $x"], "Las comillas simples no expanden variables; las dobles, sí."),
  p("b03", "Bash", `
for i in 1 2 3; do
  if [ $i -eq 2 ]; then continue; fi
  echo $i
done`, "1\n3", ["1\n2\n3", "1", "2"], "continue salta a la siguiente vuelta."),
  p("b04", "Bash", `
printf 'b\\na\\nb\\n' | sort | uniq -c | wc -l`, "2", ["3", "1", "4"], "Tras ordenar y agrupar quedan dos líneas: a y b."),
  p("b05", "Bash", `
false || echo uno
true && echo dos
false && echo tres`, "uno\ndos", ["uno\ndos\ntres", "dos", "dos\ntres"], "|| sigue si falla lo anterior; &&, si va bien."),
  p("b06", "Bash", `
f="informe.tar.gz"
echo "\${f%%.*}" "\${f##*.}"`, "informe gz", ["informe.tar gz", "informe tar.gz", "tar gz"], "%% quita lo más largo por el final y ##, por el principio."),
  p("b07", "Bash", `
echo "uno dos tres" | awk '{print $2, NF}'`, "dos 3", ["uno 3", "dos 2", "tres 3"], "$2 es el segundo campo y NF, el número de campos."),
  p("b08", "Bash", `
echo "rojo rojo" | sed 's/rojo/azul/'`, "azul rojo", ["azul azul", "rojo azul", "rojo rojo"], "Sin la opción g, sed solo cambia la primera coincidencia de cada línea."),
  p("v01", "Java", `
String a = new String("hola");
String b = new String("hola");
System.out.println(a == b);
System.out.println(a.equals(b));`, "false\ntrue", ["true\ntrue", "false\nfalse", "true\nfalse"], "== compara referencias; equals, el contenido."),
  p("v02", "Java", `
int x = 7 / 2;
double y = 7 / 2;
System.out.println(x + " " + y);`, "3 3.0", ["3 3.5", "3.5 3.5", "4 3.5"], "7 / 2 es división entera; el resultado se convierte después a double."),
  p("v03", "Java", `
class A { String f() { return "A"; } }
class B extends A { String f() { return "B"; } }
// en main:
A o = new B();
System.out.println(o.f());`, "B", ["A", "AB", "No compila"], "Polimorfismo: decide el tipo real del objeto, no el de la variable."),
  p("v04", "Java", `
String s = "abc";
s.toUpperCase();
System.out.println(s);`, "abc", ["ABC", "Abc", "No compila"], "String es inmutable: toUpperCase devuelve uno nuevo, que aquí se pierde."),
  p("v05", "Java", `
System.out.println(1 + 2 + "3" + 4 + 5);`, "3345", ["12345", "339", "15"], "Se evalúa de izquierda a derecha: suma hasta el primer texto y luego concatena."),
  p("v06", "Java", `
int[] v = {1, 2, 3};
int s = 0;
for (int i = 0; i < v.length; i += 2) s += v[i];
System.out.println(s);`, "4", ["6", "3", "2"], "Solo suma las posiciones 0 y 2: 1 + 3."),
];
