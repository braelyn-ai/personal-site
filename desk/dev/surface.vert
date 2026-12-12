attribute vec3 pigment;
attribute vec3 finish;
varying vec3 P,N,base,params;
varying vec2 st;
void main(){
 P=(modelMatrix*vec4(position,1.)).xyz;
 N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 base=pigment;params=finish;st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
