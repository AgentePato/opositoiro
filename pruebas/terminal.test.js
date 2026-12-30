import test from "node:test";
import assert from "node:assert/strict";
import { ORDENES, CONSOLAS } from "../js/retos/terminal-datos.js";
import { aceptada } from "../js/retos/terminal-motor.js";

test("cada orden tiene id único, consola y se acepta a sí misma", () => {
  assert.equal(new Set(ORDENES.map((x) => x.id)).size, ORDENES.length);
  for (const x of ORDENES) {
    assert.ok(CONSOLAS[x.consola] && x.texto && x.nota, x.id);
    for (const r of x.r) assert.ok(aceptada(x, r), `${x.id}: ${r}`);
  }
});

test("una orden no vale como respuesta de otra de la misma consola", () => {
  for (const a of ORDENES)
    for (const b of ORDENES)
      if (a !== b && a.consola === b.consola) assert.ok(!aceptada(a, b.r[0]), `${b.r[0]} se acepta en ${a.id}`);
});

const p = (id) => ORDENES.find((x) => x.id === id);
test("se toleran diferencias que no cambian el resultado", () => {
  for (const [id, s] of [
    ["l01", "ls -al"], ["l01", "ls -l -a"], ["l01", "$ ls  -la "], ["l07", 'find /var -name "*.log"'], ["l14", "sudo systemctl start nginx"],
    ["p08", "copy-item -recurse -destination D:\\B -path c:\\a"], ["p09", 'get-service|where-object {$_.status -eq "running"}'],
    ["p10", "Get-Process | Select-Object Name,Id"], ["g03", 'git commit -m "arreglo"'], ["g03", "git commit -m arreglo"], ["c01", "CONF T"], ["w01", "ipconfig  /ALL"],
  ]) assert.ok(aceptada(p(id), s), s);
});
test("se rechazan las órdenes equivocadas", () => {
  for (const [id, s] of [
    ["l01", "ls -l"], ["l01", "LS -LA"], ["l03", "chmod 755 informe.sh"], ["l21", "usermod -G docker ana"], ["l24", "ln -s web /var/www"], ["p08", "Copy-Item C:\\A D:\\B -Recursive"],
    ["d03", "docker run -d -p 80:8080 nginx"], ["g14", "git reset --hard HEAD~1"], ["l01", ""], ["l01", "   "],
  ]) assert.ok(!aceptada(p(id), s), s);
});
