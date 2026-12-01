import {test} from "node:test";
import assert from "node:assert/strict";
import {ciDatabaseUrl} from "./ciEnvironment";

test("CI rechaza bases remotas, operativas y ejecución sin marcador",()=>{
  const saved={marker:process.env.REPUESTOPRO_CI,url:process.env.DATABASE_URL,direct:process.env.DIRECT_URL};
  try {
    process.env.REPUESTOPRO_CI="1";
    for(const url of ["postgresql://test@neon.example/repuestopro_ci","postgresql://test@127.0.0.1/production","https://127.0.0.1/repuestopro_ci",""]) {
      process.env.DATABASE_URL=url;assert.throws(ciDatabaseUrl);
    }
    process.env.DATABASE_URL="postgresql://test@127.0.0.1:55439/repuestopro_ci";
    assert.equal(ciDatabaseUrl(),process.env.DATABASE_URL);assert.equal(process.env.DIRECT_URL,process.env.DATABASE_URL);
    delete process.env.REPUESTOPRO_CI;assert.throws(ciDatabaseUrl);
  } finally {
    for(const [key,value] of [["REPUESTOPRO_CI",saved.marker],["DATABASE_URL",saved.url],["DIRECT_URL",saved.direct]]) {
      if(value===undefined)delete process.env[key!];else process.env[key!]=value;
    }
  }
});
