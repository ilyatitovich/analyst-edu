import { focus, roleNames } from './roles.mjs';
const shared={
  python:['Python','pandas-groupby','Grouped summaries'],
  statistics:['Statistics','inference-basics','Statistical inference'],
  visualization:['Visualization','viz-dashboards','Dashboard design'],
  experimentation:['Experimentation','ab-analysis','Experiment analysis'],
  spreadsheets:['Spreadsheets','excel-basics','Spreadsheet formulas'],
};
const priorities={
  product:[['experimentation',.25],['statistics',.15],['python',.15]],
  bi:[['visualization',.25],['spreadsheets',.15],['python',.15]],
  data:[['python',.30],['statistics',.15],['visualization',.10]],
  marketing:[['experimentation',.20],['statistics',.20],['visualization',.15]],
  financial:[['spreadsheets',.25],['statistics',.15],['visualization',.15]],
};
export const paths=Object.entries(priorities).map(([role,skills],i)=>{
  const slug=focus[role], title=`${roleNames[role]} analyst`;
  return {slug:role,title,description:`Build the quantitative skills needed to make and defend ${roleNames[role].toLowerCase()} decisions.`,order:i+1,
    competencies:[{slug,title:`${roleNames[role]} judgment`,weight:.45},...skills.map(([k,weight])=>({slug:k,title:shared[k][0],weight}))],
    items:[...skills.map(([k],j)=>({kind:'skill',ref:shared[k][1],title:shared[k][2],competency:k,order:j+1})),
      {kind:'skill',ref:`role-${role}`,title:`${title} decisions`,competency:slug,order:4},
      {kind:'task',ref:`role-${role}-case-001`,title:'Applied case study',competency:slug,order:5},
      {kind:'task',ref:`role-${role}-mock-001`,title:`${title} mock interview`,competency:slug,order:6}]};
});
