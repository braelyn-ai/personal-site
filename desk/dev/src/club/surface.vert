varying vec3 world, face, paint;
void main(){
    vec4 p = modelMatrix * vec4(position,1.);
    world = p.xyz;
    face = normalize(mat3(modelMatrix)*normal);
    paint = color.rgb;
    gl_Position = projectionMatrix * viewMatrix * p;
}
