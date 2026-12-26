// quads into a g-buffer. v: n*4*3 (x,y in dots, z depth: larger is nearer), out: id of quad +1, and a,b (0..1 along the quad)
#include <math.h>
#include <stdint.h>
void quads(const float*v,int64_t n,int W,int H,int32_t*id,float*z,float*ua,float*ub){
 for(int64_t q=0;q<n;q++){const float*p=v+q*12;
  float x0=p[0],y0=p[1],z0=p[2],ax=p[3]-x0,ay=p[4]-y0,az=p[5]-z0,bx=p[9]-x0,by=p[10]-y0,bz=p[11]-z0;float d=ax*by-ay*bx;if(fabsf(d)<1e-9)continue;
  float mx=1e9,Mx=-1e9,my=1e9,My=-1e9;for(int i=0;i<4;i++){float X=p[i*3],Y=p[i*3+1];if(X<mx)mx=X;if(X>Mx)Mx=X;if(Y<my)my=Y;if(Y>My)My=Y;}
  int i0=(int)floorf(mx),i1=(int)ceilf(Mx),j0=(int)floorf(my),j1=(int)ceilf(My);if(i0<0)i0=0;if(j0<0)j0=0;if(i1>W)i1=W;if(j1>H)j1=H;
  for(int j=j0;j<j1;j++)for(int i=i0;i<i1;i++){float X=i+.5f-x0,Y=j+.5f-y0;float a=(X*by-Y*bx)/d,b=(ax*Y-ay*X)/d;if(a<-1e-4f||b<-1e-4f||a>1.0001f||b>1.0001f)continue;float Z=z0+a*az+b*bz;int64_t k=(int64_t)j*W+i;if(Z>z[k]){z[k]=Z;id[k]=(int32_t)q+1;ua[k]=a;ub[k]=b;}}
 }}
