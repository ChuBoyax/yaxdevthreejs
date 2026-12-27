/* GSAP + ScrollTrigger are loaded as classic scripts by boot.js (UMD builds). */
export const gsap = window.gsap;
export const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
gsap.config({ nullTargetWarn: false });
