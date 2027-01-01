import { defineConfig } from "tsdown";

export default defineConfig({
  unbundle: true,
  sourcemap: true,
  dts: {
    tsconfig: "./tsconfig.build.json",
    tsc: {
      build: true,
    },
  },
  fixedExtension: false,
  format: "esm",
  entry: ["./src/{index,cli}.ts"],
});
