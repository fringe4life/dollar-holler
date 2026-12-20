/** @type {import("stylelint").Config} */
export default {
  extends: ["stylelint-config-standard", "stylelint-config-idiomatic-order"],
  plugins: ["stylelint-prettier"],
  rules: {
    "at-rule-no-unknown": [
      true,
      {
        ignoreAtRules: [
          "apply",
          "config",
          "custom-media",
          "layer",
          "reference",
          "responsive",
          "screen",
          "source",
          "theme",
          "utility",
          "variants",
        ],
      },
    ],
    "declaration-block-no-redundant-longhand-properties": [
      true,
      {
        ignoreShorthands: ["/flex/"],
      },
    ],
    "declaration-property-value-no-unknown": true,
    "display-notation": "short",
    "no-descending-specificity": null,
    "prettier/prettier": true,
    "selector-pseudo-class-no-unknown": [
      true,
      {
        ignorePseudoClasses: ["global"],
      },
    ],
  },
  overrides: [
    {
      files: ["src/app.css"],
      rules: {
        "at-rule-allowed-list": ["layer", "font-face"],
        "selector-max-attribute": 0,
        "selector-max-class": 0,
        "selector-max-id": 0,
        "selector-max-pseudo-class": 0,
        "selector-max-type": 0,
        "selector-max-universal": 0,
      },
    },
    {
      files: ["src/lib/fonts/**/*.css"],
      rules: {
        "at-rule-allowed-list": ["font-face", "import"],
        "selector-max-attribute": 0,
        "selector-max-class": 0,
        "selector-max-id": 0,
        "selector-max-pseudo-class": 0,
        "selector-max-type": 0,
        "selector-max-universal": 0,
      },
    },
  ],
};
