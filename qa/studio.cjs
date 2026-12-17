// Inspection cameras are relative to sockets on the live, animating rig.
module.exports=async({p,filename,snap})=>{
 const poses=process.env.FRAMES?.split(' ')||[]
 await p.evaluate(q=>{
   qa.hold=true
   qa.e.setQuality(q)
   qa.hud.visibility(true)
   qa.dispatch('return')
   qa.step(1.04)
 },Number(process.env.QUALITY||3))
 const shots=[
   ['mask','face',[.57,.19,-.65],[0,.071,0],32],
   ['front','face',[-.188,.029,-1.118],[0,.061,0],31],
   ['strap','body',[.73,.105,.652],[.049,.299,.043],39],
   ['pack','body',[-.27,.287,.98],[0,.237,.055],42],
   ['hand','trunk',[1.008,.666,-.415],[.344,.691,-.557],38],
   ['profile','face',[.95,.013,.015],[0,.066,0],34],
   ['nape','face',[-.26,.11,.74],[0,.052,0],38],
   ['vest','body',[-.87,.53,1.27],[0,.399,0],44],
   ['pilot','body',[1.439,.866,-1.075],[.021,.349,-.094],38],
   ['seat','body',[-2.75,.701,1.001],[0,.213,-.19],41],
   ['scarf','trunk',[-.24,1.641,3.822],[0,1.123,.594],29],
   ['eye','skull',[1.,.232,-.656],[.279,.009,-.176],43],
   ['glass','skull',[.932,.246,-1.079],[.385,.088,-.745],32],
   ['brow','skull',[.983,.531,-1.012],[.355,.123,-.732],46],
   ['predator','skull',[2.411,.131,-.416],[.303,.063,-.341],39],
   ['chin','skull',[.67,-.32,-2.26],[0,-.099,-.262],39],
   ['bearing','hip',[-1.6,.049,.054],[-.222,.016,.05],42],
   ['paws','paw',[-1.33,.264,-.7],[0,.088,-.113],47],
   ['ankle','ankle',[-1.46,.45,1.341],[0,.213,-.112],44],
   ['overlap','trunk',[-2.06,3.286,.728],[-.231,.344,.202],52],
   ['rear','trunk',[.986,.494,6.123],[0,-.244,.937],47],
   ['muzzle','skull',[1.791,.931,-2.991],[0,.099,-.166],47],
   ['stand','trunk',[6.746,1.093,-5.456],[0,.101,-.217],42],
   ['ride','ride',[.775,.276,6.95],[0,.038,.68],43],
   ['bend','ride',[4.536,1.039,5.023],[0,.017,.364],47],
   ['roll','flight',[2.974,3.679,10.008],[0,-.043,.061],52],
   ['glide','flight',[-6.4,-1.5,-2.304],[0,-.063,-.002],51],
   ['soar','flight',[-6.22,.492,7.331],[0,.298,.327],61],
   ['span','flight',[.025,10.151,4.901],[0,-.212,.109],56],
   ['quill','flight',[-2.708,1.969,1.828],[-2.167,.17,.01],41],
   ['wrist','flight',[3.572,-1.657,1.192],[2.587,.621,-.11],42],
   ['guard','combat',[7.513,.598,-2.396],[0,.1,-.22],47],
   ['mantle','combat',[3.956,1.39,-7.386],[0,.187,-.221],43],
   ['blade','combat',[.048,8.916,.006],[0,0,-.523],58],
   ['ready','combat',[.037,1.347,7.773],[0,.295,-.281],48],
   ['thrust','combat',[2.89,1.44,-7.891],[0,.076,-.321],49],
   ['shelter','climb',[3.883,1.213,-7.515],[0,.23,-.19],42],
   ['armor','climb',[-.083,1.87,7.288],[0,.249,-.021],46],
   ['insect','climb',[0,9.027,.008],[0,0,-.425],55],
   ['climb','climb',[6.54,2.391,-4.14],[0,.1,-.144],41],
 ]
 for(const [name,mode,origin,aim,fov] of shots){
   if(poses.length&&!poses.includes(name))continue
   await p.evaluate(([name,mode,origin,aim,fov])=>{
     const {beast:a,e,state:s}=qa
     const {body,face}=a.rider,{hip,paw}=a.legs[0]
     if(['ride','flight','combat','climb'].includes(mode)){
       qa.dispatch('return')
       qa.step(.235)
       if(mode==='ride')qa.step(4.641,{drive:1,boost:true,steer:name==='bend'?.214:0})
       else{
         qa.dispatch('form'+({flight:2,combat:3,climb:1})[mode])
         qa.step(mode==='flight'?3.746:2.32,{drive:mode==='flight'?1:0,up:mode==='flight'})
         if(name==='thrust'){
           qa.dispatch('strike')
           qa.step(.336)
         }
       }
     }
     const b=({body,face,hip,paw,trunk:a.trunk,skull:a.head.skull,ankle:a.legs[2].paw})[mode]||a.trunk
     const c=e.camera,toWorld=t=>s.p.clone().set(...t).applyMatrix4(b.matrixWorld)
     const at=toWorld(aim)
     c.position.copy(toWorld(origin))
     c.lookAt(at);c.fov=fov
     c.updateProjectionMatrix();c.updateMatrixWorld()
     e.u.uFocus.value.copy(at)
   },[name,mode,origin,aim,fov])
   await p.waitForTimeout(246)
   await snap(filename+'-'+name)
 }
}
