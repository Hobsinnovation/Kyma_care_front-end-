'use client';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
export function Modal({ open, title, eyebrow, onClose, children, wide=false }: {open:boolean;title:string;eyebrow?:string;onClose:()=>void;children:ReactNode;wide?:boolean}) {
  if (!open) return null;
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e)=>{if(e.target===e.currentTarget)onClose();}}><section className={`modal ${wide?'modal-wide':''}`} role="dialog" aria-modal="true"><div className="modal-head sticky-modal-head"><div><p>{eyebrow}</p><h2>{title}</h2></div><button onClick={onClose} aria-label="Close"><X size={20}/></button></div>{children}</section></div>;
}
