import { readFile } from "node:fs/promises";
import postcss, { type AtRule, type Root, type Rule } from "postcss";
import tailwindcss from "@tailwindcss/postcss";
import { beforeAll, describe, expect, it } from "vitest";

const GLOBALS_CSS = "src/app/globals.css";

let compiledCss: Root;

function findRule(
  selector: string,
  declarationProperty: string,
  valueFragment?: string,
  parentType?: "root" | "atrule",
): Rule {
  let match: Rule | undefined;

  compiledCss.walkRules(selector, (rule) => {
    if (rule.some((node) => (
      node.type === "decl"
      && node.prop === declarationProperty
      && (!valueFragment || node.value.includes(valueFragment))
      && (!parentType || rule.parent?.type === parentType)
    ))) {
      match = rule;
    }
  });

  if (!match) {
    throw new Error(`Rule ${selector} dengan deklarasi ${declarationProperty} tidak ditemukan.`);
  }

  return match;
}

function declaration(rule: Rule, property: string) {
  const match = rule.nodes.find((node) => node.type === "decl" && node.prop === property);

  if (!match || match.type !== "decl") {
    throw new Error(`Deklarasi ${property} tidak ditemukan pada ${rule.selector}.`);
  }

  return match;
}

describe("Button motion CSS contract", () => {
  beforeAll(async () => {
    const source = await readFile(GLOBALS_CSS, "utf8");
    const result = await postcss([tailwindcss()]).process(source, { from: GLOBALS_CSS });
    compiledCss = result.root;
  });

  it("keeps the interaction transition outside cascade layers so Tailwind transition utilities cannot override it", () => {
    const interactionRule = findRule(
      ":where(button, .button-interaction)",
      "transition",
      "background-color 200ms ease-out",
    );

    expect(interactionRule.parent?.type).toBe("root");

    for (const [selector, property] of [
      [".transition-colors", "transition-property"],
      [".transition-all", "transition-property"],
      [".duration-200", "transition-duration"],
    ] as const) {
      expect(findRule(selector, property).parent).toMatchObject<Partial<AtRule>>({
        type: "atrule",
        name: "layer",
        params: "utilities",
      });
    }
  });

  it("uses fine-pointer hover timing and brief pressed feedback without applying transforms to disabled or busy controls", () => {
    const guardedSelector = ':where(button, .button-interaction):not(:disabled, [aria-disabled="true"], [aria-busy="true"])';
    const hoverRule = findRule(`${guardedSelector}:hover`, "transform", "translateY(-2px)");
    const activeRule = findRule(
      `${guardedSelector}:active`,
      "transform",
      "scale(0.98)",
      "root",
    );

    expect(hoverRule.parent).toMatchObject<Partial<AtRule>>({
      type: "atrule",
      name: "media",
      params: "(hover: hover) and (pointer: fine)",
    });
    expect(declaration(hoverRule, "transition-duration").value).toBe("200ms");
    expect(declaration(activeRule, "transition-duration").value).toBe("150ms");
  });

  it("removes interaction transforms and transitions for reduced motion", () => {
    const reducedMotionRule = findRule(
      ":where(button, .button-interaction)",
      "transform",
      "none",
    );

    expect(reducedMotionRule.parent).toMatchObject<Partial<AtRule>>({
      type: "atrule",
      name: "media",
      params: "(prefers-reduced-motion: reduce)",
    });
    expect(declaration(reducedMotionRule, "transition")).toMatchObject({
      value: "none",
      important: true,
    });
    expect(declaration(reducedMotionRule, "transform")).toMatchObject({
      value: "none",
      important: true,
    });
  });
});
