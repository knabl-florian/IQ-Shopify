if(!customElements.get('iq-magdock-loop'))customElements.define('iq-magdock-loop',class extends HTMLElement{
connectedCallback(){
if(this.ready)return;this.ready=true;const video=this.querySelector('video');if(!video)return;
this.video=video;this.visible=false;this.userPaused=false;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
video.addEventListener('pause',()=>{if(this.visible&&!this.autoPausing)this.userPaused=true;});
video.addEventListener('play',()=>{this.userPaused=false;});
this.observer=new IntersectionObserver(entries=>{for(const entry of entries){this.visible=entry.isIntersecting;if(this.visible&&this.dataset.auto==='true'&&!reduced.matches&&!this.userPaused&&!document.hidden)video.play().catch(()=>{});else if(!this.visible&&!video.paused){this.autoPausing=true;video.pause();queueMicrotask(()=>this.autoPausing=false);}}},{threshold:.35});this.observer.observe(video);
this.visibility=()=>{if(document.hidden&&!video.paused){this.autoPausing=true;video.pause();queueMicrotask(()=>this.autoPausing=false);}};document.addEventListener('visibilitychange',this.visibility);
this.motion=()=>{if(reduced.matches)video.pause();};reduced.addEventListener('change',this.motion);this.reduced=reduced;
}
disconnectedCallback(){this.observer?.disconnect();document.removeEventListener('visibilitychange',this.visibility);this.reduced?.removeEventListener('change',this.motion);}
});

