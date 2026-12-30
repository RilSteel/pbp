const INTEGER_MIN = -(2n ** 53n) + 1n;
const INTEGER_MAX = (2n ** 53n) - 1n;

function rejectSurrogates(value) {
  for (const character of value) {
    const codePoint = character.codePointAt(0);
    if (codePoint >= 0xd800 && codePoint <= 0xdfff) {
      throw new Error("unpaired surrogate is not allowed");
    }
  }
}

export function parseStrictJson(input) {
  let index = 0;

  const skipWhitespace = () => {
    while (/[\u0009\u000a\u000d\u0020]/.test(input[index] ?? "")) index += 1;
  };

  const parseString = () => {
    const start = index;
    index += 1;
    while (index < input.length) {
      const code = input.charCodeAt(index);
      if (code < 0x20) throw new Error("control character in string");
      if (input[index] === "\\") {
        index += 1;
        if (input[index] === "u") {
          if (!/^[0-9a-fA-F]{4}$/.test(input.slice(index + 1, index + 5))) {
            throw new Error("invalid unicode escape");
          }
          index += 5;
        } else if (!/["\\/bfnrt]/.test(input[index] ?? "")) {
          throw new Error("invalid string escape");
        } else {
          index += 1;
        }
        continue;
      }
      if (input[index] === '"') {
        index += 1;
        const value = JSON.parse(input.slice(start, index));
        rejectSurrogates(value);
        return value;
      }
      index += 1;
    }
    throw new Error("unterminated string");
  };

  const parseNumber = () => {
    const start = index;
    if (input[index] === "-") index += 1;
    if (input[index] === "0") {
      index += 1;
      if (/\d/.test(input[index] ?? "")) throw new Error("leading zero is not allowed");
    } else {
      if (!/[1-9]/.test(input[index] ?? "")) throw new Error("invalid integer");
      while (/\d/.test(input[index] ?? "")) index += 1;
    }
    const token = input.slice(start, index);
    if (token === "-0" || /[.eE+]/.test(token)) throw new Error("only decimal integers are allowed");
    const value = BigInt(token);
    if (value < INTEGER_MIN || value > INTEGER_MAX) throw new Error("integer is outside safe range");
    return Number(value);
  };

  const parseValue = () => {
    skipWhitespace();
    const token = input[index];
    if (token === '"') return parseString();
    if (token === "{") {
      index += 1;
      skipWhitespace();
      const object = Object.create(null);
      const keys = new Set();
      if (input[index] === "}") {
        index += 1;
        return object;
      }
      while (index < input.length) {
        skipWhitespace();
        if (input[index] !== '"') throw new Error("object key must be a string");
        const key = parseString();
        if (keys.has(key)) throw new Error("duplicate object key");
        keys.add(key);
        skipWhitespace();
        if (input[index] !== ":") throw new Error("object colon is missing");
        index += 1;
        object[key] = parseValue();
        skipWhitespace();
        if (input[index] === "}") {
          index += 1;
          return object;
        }
        if (input[index] !== ",") throw new Error("object comma is missing");
        index += 1;
      }
      throw new Error("unterminated object");
    }
    if (token === "[") {
      index += 1;
      skipWhitespace();
      const array = [];
      if (input[index] === "]") {
        index += 1;
        return array;
      }
      while (index < input.length) {
        array.push(parseValue());
        skipWhitespace();
        if (input[index] === "]") {
          index += 1;
          return array;
        }
        if (input[index] !== ",") throw new Error("array comma is missing");
        index += 1;
      }
      throw new Error("unterminated array");
    }
    if (input.startsWith("true", index)) {
      index += 4;
      return true;
    }
    if (input.startsWith("false", index)) {
      index += 5;
      return false;
    }
    if (input.startsWith("null", index)) {
      index += 4;
      return null;
    }
    if (token === "-" || /\d/.test(token ?? "")) return parseNumber();
    throw new Error("unsupported JSON value");
  };

  const value = parseValue();
  skipWhitespace();
  if (index !== input.length) throw new Error("trailing JSON data");
  return value;
}
