import { createContext, useContext, useId, useMemo, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import rough from 'roughjs';
import type { Options } from 'roughjs/bin/core';
import type { Theme } from './theme';

const generator = rough.generator();
const Context = createContext<{theme:Theme; stage:number; staticMode:boolean} | null>(null);
export function useSketch() { const value=useContext(Context); if (!value) throw new Error('Sketch primitives require a Notebook'); return value; }
export function Notebook({theme,stage,staticMode=false,title,description,children,width=960,height=520}:{theme:Theme;stage:number;staticMode?:boolean;title:string;description:string;children:ReactNode;width?:number;height?:number}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  return <Context.Provider value={{theme,stage,staticMode}}><svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={`${id}-title ${id}-desc`} data-notebook="" width={width} height={height} style={{display:'block',width:'100%',height:'auto',fontFamily:theme.body}}>
    <title id={`${id}-title`}>{title}</title><desc id={`${id}-desc`}>{description}</desc>
    <defs><pattern id={`${id}-grid`} width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke={theme.grid} strokeWidth="1"/></pattern></defs>
    <rect width={width} height={height} fill={theme.paper}/><rect width={width} height={height} fill={`url(#${id}-grid)`}/>{children}
  </svg></Context.Provider>;
}
type ShapeProps = {seed:number;stroke?:string;fill?:string;strokeWidth?:number;roughness?:number;fillStyle?:Options['fillStyle']};
type Shape = ({kind:'rect';x:number;y:number;w:number;h:number}|{kind:'ellipse';x:number;y:number;w:number;h:number}|{kind:'path';d:string}) & ShapeProps;
export function SketchShape(props:Shape) {
  const {theme}=useSketch(); const {kind,seed,stroke=theme.ink,fill='none',strokeWidth=1.8,roughness=1.1,fillStyle='solid'}=props;
  const geometry=kind==='path'?props.d:[props.x,props.y,props.w,props.h].join(',');
  const paths=useMemo(()=>{const options:Options={seed:Math.max(1,seed),stroke,fill,strokeWidth,roughness,fillStyle,hachureGap:7}; const shape=kind==='path'?generator.path(geometry,options):kind==='rect'?generator.rectangle(...(geometry.split(',').map(Number) as [number,number,number,number]),options):generator.ellipse(...(geometry.split(',').map(Number) as [number,number,number,number]),options);return generator.toPaths(shape);},[kind,geometry,seed,stroke,fill,strokeWidth,roughness,fillStyle]);
  return <g aria-hidden="true">{paths.map((p,i)=><path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill={p.fill} strokeLinecap="round" strokeLinejoin="round"/>)}</g>;
}
export function Label({x,y,children,size=22,hand=false,color,anchor='start',weight=400}:{x:number;y:number;children:ReactNode;size?:number;hand?:boolean;color?:string;anchor?:'start'|'middle'|'end';weight?:number}) {const {theme}=useSketch();return <text x={x} y={y} fontFamily={hand?theme.heading:theme.body} fontSize={size} fontWeight={weight} fill={color??theme.ink} textAnchor={anchor}>{children}</text>;}
export function Lines({x,y,lines,size=21,leading=1.25,anchor='start',color}:{x:number;y:number;lines:string[];size?:number;leading?:number;anchor?:'start'|'middle'|'end';color?:string}) {return <Label x={x} y={y} size={size} anchor={anchor} color={color}>{lines.map((l,i)=><tspan key={i} x={x} dy={i===0?0:size*leading}>{l}</tspan>)}</Label>;}
export function Heading({kicker,title,subtitle}:{kicker:string;title:string;subtitle:string}) {const {theme}=useSketch();return <g><Label x={42} y={42} size={19} color={theme.muted}>{kicker.toUpperCase()}</Label><SketchShape kind="path" d="M43 91 Q260 88 570 93 L569 105 Q280 101 42 106 Z" seed={12} fill={theme.highlight} stroke="none" roughness={0.45}/><Label x={42} y={95} size={49} hand weight={700}>{title}</Label><Label x={44} y={133} size={23} color={theme.muted}>{subtitle}</Label></g>;}
export function Reveal({step,children}:{step:number;children:ReactNode}) {const {stage,staticMode}=useSketch();const reduced=useReducedMotion();const visible=staticMode||stage>=step;return staticMode?<g>{children}</g>:<motion.g initial={false} animate={visible?"visible":"hidden"} variants={{visible:{opacity:1,y:0},hidden:{opacity:0.07,y:8}}} transition={{duration:reduced?0:0.45,ease:'easeOut'}} aria-hidden={!visible}>{children}</motion.g>;}
export function Arrow({from,to,seed,label,color,curve=0}:{from:[number,number];to:[number,number];seed:number;label?:string;color?:string;curve?:number}) {const {theme,staticMode}=useSketch();const reduced=useReducedMotion();const [x,y]=from,[a,b]=to;const mx=(a+x)/2,my=(b+y)/2+curve;const angle=Math.atan2(b-my,a-mx);const head=12;const d=`M${x} ${y} Q${mx} ${my} ${a} ${b}`;const hd=`M${a-head*Math.cos(angle-.48)} ${b-head*Math.sin(angle-.48)} L${a} ${b} L${a-head*Math.cos(angle+.48)} ${b-head*Math.sin(angle+.48)}`;const stroke=color??theme.ink;return <g>{staticMode||reduced?<SketchShape kind="path" d={d} seed={seed} stroke={stroke}/>:<motion.path d={d} fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" initial={false} variants={{hidden:{pathLength:0},visible:{pathLength:1}}} transition={{duration:.65}}/>}<SketchShape kind="path" d={hd} seed={seed+1} stroke={stroke}/>{label&&<Label x={mx} y={my-11} size={20} hand anchor="middle" color={stroke}>{label}</Label>}</g>;}
export function Note({x,y,children,color}:{x:number;y:number;children:string;color?:string}) {const {theme}=useSketch();return <Label x={x} y={y} size={25} hand color={color??theme.red}>{children}</Label>;}
export function Panel({x,y,w,h,seed,title,lines,fill,stroke}:{x:number;y:number;w:number;h:number;seed:number;title:string;lines?:string[];fill?:string;stroke?:string}) {const {theme}=useSketch();return <g><SketchShape kind="rect" x={x} y={y} w={w} h={h} seed={seed} fill={fill??theme.paper} stroke={stroke??theme.ink}/><Label x={x+w/2} y={y+34} size={29} hand weight={700} anchor="middle">{title}</Label>{lines&&<Lines x={x+w/2} y={y+65} lines={lines} size={20} anchor="middle"/>}</g>;}
export function Footer({children}:{children:string}) {const {theme}=useSketch();return <g><SketchShape kind="path" d="M42 471 Q450 474 917 471" seed={99} stroke={theme.muted} strokeWidth={1} roughness={.5}/><Label x={44} y={501} size={21} color={theme.muted}>{children}</Label></g>;}
