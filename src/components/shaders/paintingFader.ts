export const paintingFaderFrag = `
    varying vec2 vUv;

    uniform sampler2D uDissolveTexture;
    uniform float uValue;


    void main() {
        vec4 mask_color = texture2D(uDissolveTexture, vUv);
        csm_DiffuseColor = mix(vec4(0.0,0.0,0.0,0.0), csm_DiffuseColor, clamp((1.0 - mask_color.r*10.0 - (1.0 - uValue*11.0)), 0.0,  1.0));
    }

`;
export const paintingFaderVert = `
    varying vec2 vUv;
    
    void main() {
        vUv = uv;
    }
`;
