// The six images are drawn in one batch. Undo the inspection rotation
// and fit so procedural patterns use the original course and object scale.
uniform vec3 studioCenter,studioFit,studioPan;
out vec3 coursePoint,courseNormal,courseLook;
vec3 unrotate(vec3 p,int angle){
 if(angle==0)return vec3(-p.x,p.y,-p.z);
 if(angle==2)return vec3(-p.z,p.y,p.x);
 if(angle==3)return vec3(p.z,p.y,-p.x);
 if(angle==4)return vec3(p.x,p.z,-p.y);
 if(angle==5)return vec3(p.x,-p.z,p.y);
 return p;
}
vec3 restore(vec3 v){
 float c=cos(studioFit.y),s=sin(studioFit.y);
 return vec3(c*v.x-s*v.z,v.y,c*v.z+s*v.x);
}
void studyCoordinates(){
 bool sheet=studioFit.z<0.;
 vec2 shape=sheet?vec2(3.,2.):vec2(1.);
 vec2 cellSize=2.*vec2(view.z,1.)/view.y/shape;
 vec2 cell=sheet?clamp(floor(vec2(r0.w,-r1.w)/cellSize+shape*.5),vec2(0.),shape-1.):vec2(0.);
 int angle=sheet?int(cell.y*3.+cell.x):int(studioFit.z);
 vec2 offset=(vec2(1.,-1.)*(cell+.5-shape*.5)+studioPan.xy)*cellSize;
 coursePoint=restore(unrotate(world-vec3(offset,0.),angle)*studioFit.x+studioCenter);
 courseLook=restore(unrotate(vec3(0.,0.,-1.),angle));
 courseNormal=restore(unrotate(normal,angle));
}
