import {request,expect} from "@playwright/test";
import fs from "node:fs/promises";
import {apiURL,authFile} from "./support";

export default async function setup() {
  const api=await request.newContext();
  try {
    for(const port of [4310,4311]) {
      await expect.poll(async()=>{
        try{return (await api.get(`http://127.0.0.1:${port}/api/ready`,{timeout:2500})).status();}catch{return 0;}
      },{timeout:90000,intervals:[500,1000]}).toBe(200);
    }
    await fs.mkdir(".playwright/.auth",{recursive:true});
    let adminToken="";
    for(const role of ["admin","tienda","inventario"]) {
      const response=await api.post(apiURL+"/auth/login",{data:{email:`${role}@ci.example.invalid`,password:"CiOnlyPassword123!"}});
      expect(response.status()).toBe(200);
      const body=await response.json(); if(role==="admin")adminToken=body.token;
      await fs.writeFile(authFile(role),JSON.stringify({cookies:[],origins:[{origin:"http://127.0.0.1:4173",localStorage:[{name:"token",value:body.token},{name:"user",value:JSON.stringify(body.user)}]}]}),{mode:0o600});
    }
    const caps=await api.get(apiURL+"/predictions/scenarios/capabilities",{headers:{Authorization:"Bearer "+adminToken}});
    expect(caps.status()).toBe(200);
    await fs.writeFile(".playwright/capabilities.json",await caps.text());
  } finally {await api.dispose();}
}
