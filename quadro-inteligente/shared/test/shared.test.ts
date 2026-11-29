import { test } from "node:test";
import assert from "node:assert/strict";
import { compileExpression, checkExpression } from "../src/mathExpr.ts";
import { toProviderJsonSchema } from "../src/jsonSchema.ts";
import { Analysis, LessonContent, type Step } from "../src/schema.ts";
import { validateSteps, sanitizeSteps, inlineMathParts, visibleLength } from "../src/validate.ts";

test("expressões: precedência, implícita, funções e constantes", () => {
  const f = compileExpression("2x^2 - 3*sin(pi/2) + |x - 4|");
  assert.equal(f(1), 2 - 3 + 3);
  assert.ok(Math.abs(compileExpression("e^x")(1) - Math.E) < 1e-12);
  assert.equal(compileExpression("-x^2")(3), -9);
  assert.equal(compileExpression("2^3^2")(0), 512);
  assert.equal(compileExpression("sqrt(x)/2")(16), 2);
  assert.equal(compileExpression("3(x+1)")(1), 6);
});

test("expressões: rejeita código arbitrário", () => {
  assert.notEqual(checkExpression("alert(1)"), null);
  assert.notEqual(checkExpression("x; process.exit()"), null);
  assert.notEqual(checkExpression("constructor"), null);
  assert.equal(checkExpression("ln(x) + log(x)"), null);
});

function walk(node: unknown, fn: (o: Record<string, unknown>) => void) {
  if (Array.isArray(node)) node.forEach((n) => walk(n, fn));
  else if (node && typeof node === "object") {
    fn(node as Record<string, unknown>);
    Object.values(node).forEach((v) => walk(v, fn));
  }
}

test("JSON Schema compatível com saída estruturada", () => {
  for (const schema of [LessonContent, Analysis]) {
    const js = toProviderJsonSchema(schema);
    walk(js, (o) => {
      assert.ok(!("oneOf" in o), "sem oneOf");
      assert.ok(!("minItems" in o) && !("minLength" in o), "sem restrições de tamanho");
      if (o.type === "object" && o.properties) {
        assert.equal(o.additionalProperties, false);
        assert.deepEqual(o.required, Object.keys(o.properties as object));
      }
    });
  }
});

const baseStep = (over: Partial<Step>): Step => ({
  id: "s1", kind: "introduction", title: "T", goal: "", newPage: false, board: [], script: [], teacherNotes: "", studentQuestions: [], scratchpads: [], ...over,
});

test("validação semântica encontra problemas e o saneamento remove referências quebradas", () => {
  const steps: Step[] = [
    baseStep({
      board: [
        { id: "a", type: "text", variant: "body", content: "x", ink: "ink", align: "left" },
        { id: "a", type: "divider", ink: "ink" },
        { id: "c", type: "connector", from: "a", to: "zzz", ink: "red", style: "arrow", label: "" },
      ],
      script: [{ text: "oi", elements: ["a", "nao-existe"] }],
    }),
  ];
  const problems = validateSteps(steps);
  assert.ok(problems.some((p) => p.includes("duplicado")));
  assert.ok(problems.some((p) => p.includes("nao-existe")));
  assert.ok(problems.some((p) => p.includes("zzz")));
  const clean = sanitizeSteps(steps);
  assert.deepEqual(clean[0].script[0].elements, ["a"]);
  assert.equal(clean[0].board.some((e) => e.type === "connector"), false);
});

test("organização do quadro: anotações e rótulos de vetor longos demais são apontados", () => {
  assert.equal(visibleLength("$F = 20\\,\\text{N}$"), 6);
  assert.equal(visibleLength("a massa some!"), 13);
  const long = "o atrito estático faz o papel da resultante centrípeta nesta curva plana";
  const steps: Step[] = [
    baseStep({
      board: [
        { id: "d", type: "derivation", layout: "vertical", size: "md", lines: [
          { latex: "a = b", ink: "ink", connector: "none", annotation: "dividindo por m" },
          { latex: "b = c", ink: "ink", connector: "implies", annotation: long },
        ] },
        { id: "g", type: "diagram", width: "sm", xRange: [0, 2], yRange: [0, 2], caption: "", shapes: [
          { kind: "vector", from: [0, 0], to: [1, 0], ink: "red", label: "$F = 20\\,\\text{N}$" },
          { kind: "vector", from: [0, 0], to: [0, 1], ink: "red", label: "força que a mesa faz sobre o bloco, para cima" },
        ] },
      ],
      script: [{ text: "oi", elements: ["d", "g"] }],
    }),
  ];
  const problems = validateSteps(steps);
  assert.equal(problems.filter((p) => p.includes("anotação longa")).length, 1);
  assert.equal(problems.filter((p) => p.includes("rótulo de vetor longo")).length, 1);
});

test("extrai LaTeX inline", () => {
  assert.deepEqual(inlineMathParts("a $x^2$ e $\\theta$"), ["x^2", "\\theta"]);
});

test("simulador: parâmetros fora do catálogo ou dos limites são apontados e saneados", async () => {
  const { validateSimulator, sanitizeSimulator, simValues, SIM_KINDS, SIM_SPECS } = await import("../src/index.ts");
  const sim = {
    kind: "projectile" as const,
    title: "Teste",
    goal: "",
    params: [{ key: "v0", value: 500 }, { key: "inexistente", value: 1 }],
    experiments: [
      { id: "e1", title: "a", instruction: "a", params: [{ key: "g", value: 7 }], question: "a", answer: "a" },
      { id: "e2", title: "b", instruction: "b", params: [{ key: "ang", value: 45 }], question: "b", answer: "b" },
    ],
    studentQuestions: [],
  };
  const problems = validateSimulator(sim);
  assert.ok(problems.some((p) => p.includes('"v0"')));
  assert.ok(problems.some((p) => p.includes('"inexistente"')));
  assert.ok(problems.some((p) => p.includes('"g"')));
  const clean = sanitizeSimulator(sim)!;
  assert.deepEqual(clean.params, [{ key: "v0", value: 60 }]);
  assert.equal(clean.experiments[0].params[0].value, 9.8); // opção mais próxima
  assert.equal(validateSimulator(clean).length, 0);
  // todo simulador tem padrões dentro dos próprios limites
  for (const k of SIM_KINDS) {
    const v = simValues(k);
    for (const p of SIM_SPECS[k].params) assert.ok(p.choices ? p.choices.some((c) => c.value === v[p.key]) : v[p.key] >= p.min && v[p.key] <= p.max, `${k}.${p.key}`);
  }
});
