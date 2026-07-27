'use client';
import { AppShell } from '@/components/AppShell';
import { ExpenseWorkspace } from '@/components/ExpenseWorkspace';
import { UtilityAccountsPanel } from '@/components/UtilityAccountsPanel';
export default function Page(){return <AppShell eyebrow="Monthly recurring dues" title="Utility Bills"><UtilityAccountsPanel/><div style={{height:15}}/><ExpenseWorkspace utilityOnly title="Utility Bills" eyebrow="Electricity, internet, water and other services"/></AppShell>}
