// Lets TypeScript see react-three-fiber's JSX elements (<primitive>, <mesh>, ...): @types/react 18.3+ moved JSX under React.JSX,
// which @react-three/fiber v8 does not extend. Without this, `tsc --noEmit` reports "Property 'primitive' does not exist" (harmless at render time).
import type { ThreeElements } from "@react-three/fiber";
declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}
