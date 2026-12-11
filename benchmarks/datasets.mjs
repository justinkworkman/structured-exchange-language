import { readFileSync } from "node:fs";
// Deterministic synthetic fixtures; no external data or random state.
export const datasets = Object.fromEntries([1,10,100,1000].flatMap(n=>[
 [`records-${n}`,Array.from({length:n},(_,id)=>({id,name:"Customer "+id,active:id%3!==0,balance:id*1.25}))],
 [`sparse-${n}`,Array.from({length:n},(_,id)=>id%2?{id,notes:null}:{id,status:"open",tags:["a","b"]})],
 [`nested-${n}`,Array.from({length:n},(_,id)=>({id,config:{enabled:true,regions:["US","EU"],limits:{max:100,min:0}}}))],
 [`mixed-${n}`,Array.from({length:n},(_,id)=>[null,true,id,"雪 | \"quoted\"\n", {id}][id%5])],
 [`text-${n}`,Array.from({length:n},(_,id)=>({id,body:"The quick brown fox jumps over the lazy dog. ".repeat(8)+id}))]
]));

// Actual repository configuration, not synthetic data. The retired SDK tsconfig is preserved as a historical fixture.
for (const file of ["package.json","package-lock.json","tsconfig.json"]) {
 datasets["real-"+file]=JSON.parse(readFileSync(new URL(file === "tsconfig.json" ? "./fixtures/tsconfig.json" : "../"+file,import.meta.url),"utf8"));
}

// Synthetic identifier-rich agent exchange workload; not production traffic.
for (const n of [1,10,100,1000]) datasets["agent-"+n]=Array.from({length:n},(_,id)=>({id,agent:["ResearchAgent","ReviewAgent","PlanningAgent"][id%3],operation:["Summarize","Validate","Classify"][id%3],status:id%2?"Completed":"Pending",priority:id%3?"Normal":"High",confidence:0.98}));
