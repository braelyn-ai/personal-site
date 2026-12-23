varying vec3 world, point, face, paint;
varying vec2 surface;
#ifdef CAMERA
varying vec3 localBody;
#endif
#ifdef SOLID
uniform mat4 relaxHair;
varying vec2 machinedUV;
#endif
void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    point=vec3(79.-p.z,p.y+27.,p.x+74.)*.125;
    vec3 n=normalize(mat3(modelMatrix)*normal);
    face=vec3(-n.z,n.y,n.x);
    #ifdef CAMERA
        // Millimetres in the camera body, independent of its turntable angle
        // and of the per-mesh scale used to decompress positions.
        localBody=position*length(modelMatrix[0].xyz)*125.;
    #endif
    #ifdef SOLID
        // Model-space metres keep oil marks on the rotating gear and shaft.
        machinedUV=(position.xz+position.y*vec2(.31,.67))*length(modelMatrix[0].xyz)*.125;
        // The roots follow the head. Longer ends settle over her shoulders.
        if(floor(uv.x*64.)==35.){
            vec3 rest=(relaxHair*vec4(point,1.)).xyz;
            float loose=.95*(1.-smoothstep(1.05,1.243,rest.y));
            point=mix(point,rest,loose);
            face=normalize(mix(face,mat3(relaxHair)*face,loose));
            p.xyz=vec3(point.z,point.y,-point.x)*8.+vec3(-74.,-27.,79.);
        }
    #endif
    world=p.xyz;
    paint=color.rgb;
    surface=uv;
    gl_Position=projectionMatrix*viewMatrix*p;
}
