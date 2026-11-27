import { solvro } from "@solvro/config/eslint";

export default solvro({
  rules: {
    "@typescript-eslint/no-unsafe-member-access": "off",
    "@typescript-eslint/no-unsafe-assignment": "off",
    "@typescript-eslint/no-unsafe-call": "off",
    "@typescript-eslint/no-unsafe-return": "off",
    "@typescript-eslint/no-unsafe-argument": "off",
    "@typescript-eslint/no-unsafe-enum-comparison": "off",
    "@typescript-eslint/no-explicit-any": "off",
    "@typescript-eslint/no-misused-spread": "off",
    "@typescript-eslint/strict-boolean-expressions": "off",
    "@typescript-eslint/restrict-plus-operands": "off",
    "@typescript-eslint/restrict-template-expressions": "off",
    "@darraghor/nestjs-typed/api-method-should-specify-api-response": "off",
    "@darraghor/nestjs-typed/api-method-should-specify-api-operation": "off",
    "@darraghor/nestjs-typed/controllers-should-supply-api-tags": "off",
    "@typescript-eslint/prefer-nullish-coalescing": "off",
    "@typescript-eslint/no-unnecessary-condition": "off",
    "@typescript-eslint/no-unnecessary-type-conversion": "off",
    "unicorn/prevent-abbreviations": "off",
    "unicorn/no-array-sort": "off",
    "unicorn/no-array-reverse": "off",
    "unicorn/import-style": "off",
    "import/export": "off",
    "@typescript-eslint/require-await": "off",
    "@typescript-eslint/promise-function-async": "off",
    "@darraghor/nestjs-typed/validated-non-primitive-property-needs-type-decorator":
      "off",
  },
});
