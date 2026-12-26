// Windows Docker Desktop occasionally ignores bridge host_binding_ipv4.
// Recreate only this project's generated containers, retaining volumes and CLI-injected files.
const {execFileSync}=require("node:child_process");
const http=require("node:http");
const docker=(...args)=>execFileSync("docker",args,{stdio:["pipe","pipe","pipe"]}).toString().trim();
const inspect=name=>JSON.parse(docker("inspect",name))[0];
async function bind(service,files){
 const name="supabase_"+service+"_nexaflow-ai", backup=name+"-before-binding";
 const {Config,HostConfig,NetworkSettings,Mounts}=inspect(name);
 if(HostConfig.NetworkMode!=="nexaflow-local")throw Error("Unexpected network");
 if(service==="db"&&!Mounts.some(m=>m.Name===name))throw Error("Expected persistent DB volume");
 const ports=Object.values(HostConfig.PortBindings).flat();
 if(ports.every(p=>p.HostIp==="127.0.0.1"))return;
 for(const p of ports)p.HostIp="127.0.0.1";
 const net=HostConfig.NetworkMode;
 const payload=JSON.stringify({...Config,HostConfig,NetworkingConfig:{EndpointsConfig:{[net]:{Aliases:NetworkSettings.Networks[net].Aliases}}}});
 docker("stop",name);
 docker("rename",name,backup);
 let created=false;
 try{
  await new Promise((resolve,reject)=>{
   const request=http.request({socketPath:"//./pipe/dockerDesktopLinuxEngine",path:"/v1.51/containers/create?name="+name,method:"POST",
    headers:{"Content-Type":"application/json","Content-Length":Buffer.byteLength(payload)}},response=>{
     response.resume();response.on("end",()=>response.statusCode===201?resolve():reject(Error("Container creation returned "+response.statusCode)));
    });
   request.on("error",reject);request.end(payload);
  });
  created=true;
  for(const file of files){
   const archive=execFileSync("docker",["cp",backup+":"+file,"-"],{stdio:["pipe","pipe","pipe"],maxBuffer:10000000});
   execFileSync("docker",["cp","-a","-",name+":"+require("node:path").posix.dirname(file)],{input:archive,stdio:["pipe","pipe","pipe"]});
  }
  docker("start",name);
  for(let i=0;i<45;i++){
   const state=inspect(name).State;
   if(state.Running&&(!state.Health||state.Health.Status==="healthy")&&i>=3){
    const bindings=docker("port",name);
    if(!bindings.includes("127.0.0.1:")||bindings.includes("0.0.0.0"))throw Error("Wrong binding");
    console.log(name,bindings);
    docker("rm",backup); // stopped generated container only, no volumes
    return;
   }
   await new Promise(r=>setTimeout(r,1000));
  }
  throw Error("Readiness timed out");
 }catch(e){
  if(created)docker("rm","-f",name);
  docker("rename",backup,name);
  docker("start",name);
  throw e;
 }
}
(async()=>{
 await bind("db",["/etc/postgresql-custom/pgsodium_root.key","/etc/postgresql.schema.sql","/etc/postgresql/postgresql.conf"]);
 await bind("kong",["/home/kong/custom_nginx.template","/home/kong/kong.yml","/home/kong/localhost.crt","/home/kong/localhost.key"]);
})().catch(e=>{console.error(e.message.split("\n")[0]);process.exitCode=1});
