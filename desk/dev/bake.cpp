// Offline diffuse transport on a 10 cm lattice. Each free probe stores mean
// incoming radiance. Trace to the first Lambertian surface, cache its outgoing
// radiance per face, then feed it into the next transport iteration.
#include <algorithm>
#include <array>
#include <cmath>
#include <fstream>
#include <iostream>
#include <vector>
struct V {
    float x,y,z;
    V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
    V operator*(V b) const {return {x*b.x,y*b.y,z*b.z};}
    V operator*(float s) const {return {x*s,y*s,z*s};}
    float dot(V b) const {return x*b.x+y*b.y+z*b.z;}
};
std::istream& operator>>(std::istream& in,V& a){return in>>a.x>>a.y>>a.z;}
constexpr int X=80,Y=44,Z=64,N=X*Y*Z,R=96;
int idx(int x,int y,int z){return x+X*(y+Y*z);}
V position(int i){return {(i%X+.5f)*.1f-4,(i/X%Y+.5f)*.1f-1.6f,(i/X/Y+.5f)*.1f-4};}
V solid[N],sum[N],prevLight[N];
struct Face { int probe; V color,normal,light; };
std::vector<Face> faces(1);
int ids[N][6];
constexpr int steps[]={1,-1,X,-X,X*Y,-X*Y};
constexpr V normals[]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};
bool inside(V p){return fabs(p.x)<4 && p.y> -1.6 && p.y<2.8 && p.z> -4 && p.z<2.4;}
int trace(int i,V d,float limit=100){
    // Amanatides-Woo traversal from a cell center.
    float delta[]={.1f/fabsf(d.x),.1f/fabsf(d.y),.1f/fabsf(d.z)};
    float t[]={delta[0]*.5f,delta[1]*.5f,delta[2]*.5f};
    int dir[]={d.x<0,2+(d.y<0),4+(d.z<0)};
    while(true){
        int a=t[0]<t[1]?0:1;
        if(t[2]<t[a]) a=2;
        if(t[a]>limit)return 0;
        int k=dir[a];
        if(!inside(position(i)+normals[k]*.1f))return 0;
        if(ids[i][k])return ids[i][k];
        i+=steps[k];t[a]+=delta[a];
    }
}
int main(){
    std::ifstream in("room.txt");
    V p,size,color;
    while(in>>p>>size>>color)for(int i=0;i<N;i++){
        V q=position(i)+p*(-1);
        if(fabs(q.x)<size.x*.5 && fabs(q.y)<size.y*.5 && fabs(q.z)<size.z*.5)solid[i]=color;
    }
    for(int i=0;i<N;i++)if(!solid[i].x)for(int k=0;k<6;k++){
        if(!inside(position(i)+normals[k]*.1f))continue;
        V a=solid[i+steps[k]];
        if(a.x){ids[i][k]=faces.size();faces.push_back({i,a,normals[k]*(-1),{}});}
    }
    struct Light{V pos,power;};
    Light lights[]={{{1.28f,1.14f,.22f},{2,1.15,.52}},{{-1,.61,.32},{.08,.72,.44}},
                    {{0,.55,-2.5},{6,.09,.04}},{{-2,2,1},{.45,.75,1.8}}};
    for(auto& f:faces)for(auto l:lights){
        V d=l.pos+position(f.probe)*(-1);
        float len=sqrtf(d.dot(d));
        if(!trace(f.probe,d*(1/len),len)) f.light=f.light+f.color*l.power*(std::max(0.f,d.dot(f.normal))/(3.14159f*len*(.15f+len*len)));
    }
    std::vector<unsigned> hits(N*R);
    for(int r=0;r<R;r++){
        float y=(r+.5f)*2/R-1,a=r*2.39996323f,s=sqrtf(1-y*y);
        V d={s*cosf(a),y,s*sinf(a)};
        for(int i=0;i<N;i++)if(!solid[i].x)hits[i*R+r]=trace(i,d);
    }
    for(int bounce=1;bounce<=4;bounce++){
        double energy=0;
        for(int i=0;i<N;i++){
            V v={};
            for(int r=0;r<R;r++)v=v+faces[hits[i*R+r]].light;
            prevLight[i]=v*(1.f/R);
            sum[i]=sum[i]+prevLight[i];
            energy+=v.x+v.y+v.z;
        }
        std::cerr<<"Bounce "<<bounce<<" energy "<<energy/R<<"\n";
        if(!(energy>0))return 1;
        for(auto& f:faces)f.light=f.color*prevLight[f.probe];
    }
    std::ofstream out("irradiance.gi",std::ios::binary);
    for(V v:sum)for(float c:{v.x,v.y,v.z,0.f})out.put(std::min(255.f,255*sqrtf(c)));
    return !out;
}
