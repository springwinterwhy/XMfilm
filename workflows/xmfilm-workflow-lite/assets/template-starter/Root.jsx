import React from 'react';
import {AbsoluteFill, Composition, useCurrentFrame, useVideoConfig, registerRoot} from 'remotion';
import {markup, validate} from './scene.mjs';
import raw from './video.config.json';
const config=validate(raw);
function Film(){const frame=useCurrentFrame();const {fps}=useVideoConfig();return <AbsoluteFill><div style={{width:'100%',height:'100%'}} dangerouslySetInnerHTML={{__html:markup(config,frame/fps)}}/></AbsoluteFill>;}
registerRoot(()=> <Composition id="WorkflowTemplate" component={Film} width={config.width} height={config.height} fps={config.fps} durationInFrames={Math.round(config.duration*config.fps)}/>);
