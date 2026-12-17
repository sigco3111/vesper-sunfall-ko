// A repeatable route using controller input. Times in fixed 10 ms ticks.
// No position or form, health, energy, enemy or progress values are assigned.
export function ride(t,api=window.qa){
 const {state:s,dispatch}=api
 const input={drive:0,steer:0,boost:false,up:false,dive:false,attack:false}
 if(t<0)return input
 const tap=key=>dispatch(key)
 const forward=(boost=false)=>{input.drive=1;input.boost=boost}
 if(t===163)tap('jump')
 if(t===211)tap('form2')
 if(t===374)tap('form1')
 if(t<211)forward(true)
 else if(t<374){forward();input.dive=t>=313}
 else if(t<617)forward(t<390||t>481)
 if(t===640)tap('form3')
 if(t===731)tap('pulse')
 if(t>=805&&t<833)input.attack=true
 if(t===945)tap('use')
 if(t===1044)tap('form0')
 // Recover the same bearing after turning to face a moving opponent.
 if(t>=1044&&t<1104)input.steer=Math.max(-1,Math.min(1,(-.544-s.yaw-.222*s.turn)*19.87))
 if(t>=1104&&t<1520)forward(true)
 if(t>=1299&&t<1341)input.steer=1
 if(t>=1506&&t<1540)input.steer=-1
 if(t===1520)tap('form2')
 if(t>=1520&&t<1830){
   forward()
   if(t>=1663&&t<1748)input.dive=true
   if(t>=1640&&t<1680)input.steer=1
   if(t===1748)tap('leftRoll')
 }
 if(t>=1830&&t<2026){forward(true);input.up=true}
 if(t>=2026&&t<2146){input.drive=-1;input.up=true}
 return input
}
