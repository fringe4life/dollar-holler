##### v4.3.0 https://github.com/fallow-rs/fallow/releases/tag/v4.3.0

- **The new `unused-argument-key` rule reports object argument fields that a function never reads.** The rule is off by default; enable it in `rules` or run `fallow dead-code --only-rules unused-argument-key`. Fallow reports a key only when all callers and parameter uses are visible, and skips exported types, shared types, spreads, computed keys, and forwarded parameters. Check field values for side effects before removing them because no automatic fix exists (#7909).
  Thanks [@Smrtnyk](https://github.com/Smrtnyk) for the report.

- **The new `unused-frozen-object-member` rule reports unread keys in internal `Object.freeze({ ... })` literals.** The rule is off by default; enable it in `rules`, in a file override, or with `--only-rules unused-frozen-object-member`. No automatic fix exists because key values can have side effects. JSON findings include `reachability_caveats[]` when the import graph is incomplete (#7910).
  Thanks [@Smrtnyk](https://github.com/Smrtnyk) for the report.

- **`fallow dead-code` can report named Vue slots that no reachable caller fills.** Set `rules.absent-component-slot` to `warn` or `error` to enable this check. Each finding lists every matching `<slot>` tag, whether it has fallback content, and the inspected callers. Fallow skips public components, dynamic slot names, components that forward all slots, and components used outside templates, and provides no automatic fix (#7911).
  Thanks [@Smrtnyk](https://github.com/Smrtnyk) for the report.

- **`fallow dead-code` can report emitted Vue events that no reachable caller listens to.** Set `rules.absent-component-listener` to `warn` or `error` to enable this check. Fallow counts `v-model`, `.sync`, and `onEvent` props as listeners, and skips public components, computed event names, and dynamic listener bindings. Check callers for missing handlers before removing an event because no automatic fix exists (#7912).
### Vue, Svelte, and Astro

- **Imports read by a destructuring Svelte declaration tag are no longer reported as unused.** Fallow credits initializers and defaults in `{const { a } = ...}`, `{const [a] = ...}`, and destructuring `{@const ...}` tags, and treats destructured names as local bindings (#8039).
  Thanks [@JuanMCanchala](https://github.com/JuanMCanchala) for the patch in [#8045](https://github.com/fallow-rs/fallow/pull/8045).

- **Imports read by a Svelte `{let ...}` declaration tag are no longer reported as unused.** Fallow now reads `{let ...}` tags like `{const ...}` and `{@const ...}`. All three credit initializers and the types in annotations such as `rows: Row[]`. An import that only shares a name with a declared local no longer counts as used (#8053).
  Thanks [@vovanmix](https://github.com/vovanmix) for the patch in [#8061](https://github.com/fallow-rs/fallow/pull/8061).

- **Vue and Svelte templates bind the correct names when destructuring with nested or conditional defaults.** Fallow credits imports read by conditional defaults and treats names declared by nested patterns with defaults as local bindings (#8054).
  Thanks [@JuanMCanchala](https://github.com/JuanMCanchala) for the patch in [#8071](https://github.com/fallow-rs/fallow/pull/8071).

- **An import that only a Svelte snippet parameter default reads is no longer reported as unused.** Fallow reads default values such as `{#snippet row({ item = flag ? x : y })}` (#8074).
  Thanks [@1RB](https://github.com/1RB) for the patch in [#8078](https://github.com/fallow-rs/fallow/pull/8078).

- **A type that only a Svelte snippet parameter annotation reads is no longer reported as unused.** Fallow reads parameter annotations such as `{#snippet row(item: MyType)}` (#8079).
  Thanks [@1RB](https://github.com/1RB) for the patch in [#8088](https://github.com/fallow-rs/fallow/pull/8088).

- **A type that only a generic Svelte snippet reads is no longer reported as unused.** Fallow reads generic snippets such as `{#snippet row<T extends Row>(item: T)}` and parameter lists ending with a `//` comment (#8091).
