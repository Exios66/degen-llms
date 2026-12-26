/**
 * One tone curve for the traced rooms, the figures in them and the city behind: the short AgX of the city's pictures (scripts/skyline, look.json).
 * Importing this file makes it three.js' "custom" curve, for materials drawn straight to the screen and for the last pass alike.
 */
import { ShaderChunk } from "../../../vendor/three.bundle.js";

/** As in docs/assets/skyline/look.json (`power`, `saturation`); scripts/smoke-test-traced.mjs compares them. */
export const TONE = { power: 1.38, saturation: 1.34 };

/** `cityTone(c)`: linear, exposed light to the screen's own sRGB values. */
export const TONE_GLSL = `vec3 cityTone(vec3 c) {
    c = max(c, 1e-10) * mat3(0.842479062253094, 0.0784335999999992, 0.0792237451477643, 0.0423282422610123, 0.878468636469772, 0.0791661274605434, 0.0423756549057051, 0.0784336, 0.879142973793104);
    c = (clamp(log2(max(c, 1e-10)), -12.47393, 4.026069) + 12.47393) / 16.5;
    c = clamp((((((15.5 * c - 40.14) * c + 31.96) * c - 6.868) * c + 0.4298) * c + 0.1191) * c - 0.00232, 0.0, 1.0);
    c = pow(c, vec3(${TONE.power})); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = l + (c - l) * ${TONE.saturation};
    return clamp(c * mat3(1.19687900512017, -0.0980208811401368, -0.0990297440797205, -0.0528968517574562, 1.15190312990417, -0.0989611768448433, -0.0529716355144438, -0.0980434501171241, 1.15107367264116), 0.0, 1.0);
  }`;

/** three.js puts the screen's transfer curve on whatever comes out of a tone curve, so it is taken off here first. */
const CUSTOM = `${TONE_GLSL}
vec3 CustomToneMapping( vec3 color ) {
  color = cityTone(color * toneMappingExposure);
  return mix(color / 12.92, pow((color + 0.055) / 1.055, vec3(2.4)), step(0.04045, color));
}`;
const PLAIN = "vec3 CustomToneMapping( vec3 color ) { return color; }";
if (ShaderChunk.tonemapping_pars_fragment.includes(PLAIN)) ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(PLAIN, CUSTOM);

/**
 * The most any surface sends out. The glint of the sun in polished steel or falling water is tens of thousands of times a white wall, more than the half floats of the
 * pictures hold: it became infinite there, and the soft reflections made from such a picture spread it over the whole place. Brighter than this nothing looks on a screen.
 */
export const BRIGHTEST = 12;
ShaderChunk.opaque_fragment = `outgoingLight = clamp(outgoingLight, vec3(0.0), vec3(${BRIGHTEST.toFixed(1)}));\n${ShaderChunk.opaque_fragment}`;
