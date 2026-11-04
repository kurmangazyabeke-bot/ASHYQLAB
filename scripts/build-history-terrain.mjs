// Source archive: Natural Earth II 1:50m, v3.2.0 (public domain).
// Download/extract NE2_50M_SR_W.zip under test-results/history/terrain-source/extracted first.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { createProjection } from '../src/features/history/geography.js';
const require=createRequire(import.meta.url),sharp=require(process.env.SHARP_MODULE||'sharp');
const source='test-results/history/terrain-source/extracted/NE2_50M_SR_W/NE2_50M_SR_W.tif';
const worldFile=fs.readFileSync(source.replace('.tif','.tfw'),'utf8').trim().split(/\s+/).map(Number);
const {data,info}=await sharp(source,{limitInputPixels:false}).removeAlpha().raw().toBuffer({resolveWithObject:true});
const geo=JSON.parse(fs.readFileSync('assets/history/kazakhstan.geojson','utf8')),project=createProjection(geo);
const frame={x:-500,y:-350,width:2100,height:1350},width=3360,height=2160,output=Buffer.alloc(width*height*3);
const sample=(x,y,channel)=>{
 const left=Math.max(0,Math.min(info.width-2,Math.floor(x))),top=Math.max(0,Math.min(info.height-2,Math.floor(y))),fx=Math.max(0,Math.min(1,x-left)),fy=Math.max(0,Math.min(1,y-top));
 const at=(dx,dy)=>data[((top+dy)*info.width+left+dx)*info.channels+channel];
 return (at(0,0)*(1-fx)+at(1,0)*fx)*(1-fy)+(at(0,1)*(1-fx)+at(1,1)*fx)*fy;
};
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const [lon,lat]=project.invert([frame.x+(x+.5)/width*frame.width,frame.y+(y+.5)/height*frame.height]);
 const sx=(lon-worldFile[4])/worldFile[0],sy=(lat-worldFile[5])/worldFile[3],offset=(y*width+x)*3;
 if(!Number.isFinite(sx)||!Number.isFinite(sy)||sx<0||sy<0||sx>=info.width-1||sy>=info.height-1){output.set([14,31,46],offset);continue;}
 for(let c=0;c<3;c++)output[offset+c]=Math.round(sample(sx,sy,c));
}
await sharp(output,{raw:{width,height,channels:3}}).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toFile('assets/history/terrain-relief.jpg');
const night=Buffer.alloc(output.length);
for(let i=0;i<output.length;i+=3){
 const [r,g,b]=output.subarray(i,i+3),light=(r*.2126+g*.7152+b*.0722)/255;
 if(b>r*1.02&&b>g*.99)night.set([14+light*5,29+light*9,44+light*12],i);
 else {const shade=Math.max(0,Math.min(1,(light-.25)/.7));night.set([24+shade*76,39+shade*79,44+shade*69],i);}
}
await sharp(night,{raw:{width,height,channels:3}}).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toFile('assets/history/terrain-night.jpg');
fs.writeFileSync('assets/history/terrain-metadata.json',JSON.stringify({title:'Natural Earth II with shaded relief and water',version:'3.2.0',scale:'1:50m',source:'https://naciscdn.org/naturalearth/50m/raster/NE2_50M_SR_W.zip',documentation:'https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-2/',license:'Public domain',terms:'https://www.naturalearthdata.com/about/terms-of-use/',sourceSha256:crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex'),projection:'Albers equal-area conic, standard parallels 42 and 53 degrees N; same projection as map vectors',frame,pixels:[width,height],processing:'Bilinear resampling from the georeferenced source raster. Idealized physical background, not a historical shoreline reconstruction.'},null,2)+'\n');
console.log('Projected terrain raster:',width,height,fs.statSync('assets/history/terrain-relief.jpg').size,'bytes');
