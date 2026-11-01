// Metro turns CSS imports into Uniwind styles; TypeScript only needs to allow them.
declare module "*.css";

declare module "*.png" {
  import type { ImageSourcePropType } from "react-native";

  const source: ImageSourcePropType;
  export default source;
}
