varying vec3 world, point, face, paint;
varying vec2 surface;
void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    world=p.xyz;
    point=vec3(79.-p.z,p.y+27.,p.x+74.)*.125;
    vec3 n=normalize(mat3(modelMatrix)*normal);
    face=vec3(-n.z,n.y,n.x);
    paint=color.rgb;
    surface=uv;
    gl_Position=projectionMatrix*viewMatrix*p;
}
