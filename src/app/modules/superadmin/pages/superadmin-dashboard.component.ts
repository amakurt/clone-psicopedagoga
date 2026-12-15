import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';
import {
  SuperAdminService,
  SuperAdminStats,
  TenantListItem,
  EvolutionGatewayStatus,
  ClinicWhatsAppInstance,
  WhatsAppQrCodeResponse,
  BillingStats,
  SubscriptionInvoiceItem,
  SaaSBillingConfig,
  SavedBackupFile,
} from '../../../core/services/superadmin.service';
import { ToastService } from '../../../shared/components/toast.component';
import { DialogService } from '../../../shared/services/dialog.service';

@Component({
  selector: 'app-superadmin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 selection:bg-cyan-500/30 selection:text-cyan-200">
      
      <!-- Topo / Header Master -->
      <div class="max-w-7xl mx-auto space-y-6">
        
        <header class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold tracking-wider uppercase mb-2">
              <span class="material-icons text-sm">shield_person</span>
              Painel Master SaaS
            </div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Gestão Central da Plataforma
            </h1>
            <p class="text-slate-400 text-sm mt-1">
              Controle global de clínicas, assinaturas, gateway Evolution API e WhatsApp multi-tenant.
            </p>
          </div>

          <div class="flex items-center gap-3">
            <button
              (click)="refreshCurrentTab()"
              [disabled]="loading() || whatsappLoading()"
              class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 hover:text-white transition-all text-xs sm:text-sm font-semibold flex items-center gap-2 border border-slate-700/80 shadow-sm"
              title="Atualizar dados">
              <span class="material-icons text-base" [class.animate-spin]="loading() || whatsappLoading()">refresh</span>
              Atualizar
            </button>

            <a
              routerLink="/app/dashboard"
              class="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-white transition-all text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-lg shadow-cyan-600/20"
              title="Acessar o painel clínico">
              <span class="material-icons text-base">domain</span>
              Entrar no App Clínico
            </a>

            <button
              (click)="logout()"
              class="px-3.5 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 active:scale-95 text-red-400 hover:text-red-300 transition-all text-xs sm:text-sm font-semibold flex items-center gap-1.5 border border-red-500/20 shadow-sm"
              title="Desconectar do Painel Master">
              <span class="material-icons text-base">logout</span>
              <span class="hidden sm:inline">Sair</span>
            </button>
          </div>
        </header>

        <!-- Seletor de Abas Master -->
        <div class="flex flex-wrap items-center gap-2 border-b border-slate-800/80 pb-3">
          <button
            (click)="setTab('tenants')"
            [ngClass]="activeTab() === 'tenants' ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 shadow-lg shadow-cyan-500/10' : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'"
            class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center gap-2 whitespace-nowrap">
            <span class="material-icons text-base">domain</span>
            Clínicas & Planos
          </button>

          <button
            (click)="setTab('whatsapp')"
            [ngClass]="activeTab() === 'whatsapp' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-lg shadow-emerald-500/10' : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'"
            class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center gap-2 whitespace-nowrap">
            <span class="material-icons text-base">chat</span>
            WhatsApp (Evolution)
            @if (gatewayStatus()?.health?.online) {
              <span class="size-2 rounded-full bg-emerald-400 animate-pulse" title="Gateway Online"></span>
            } @else if (gatewayStatus()) {
              <span class="size-2 rounded-full bg-red-400" title="Gateway Offline"></span>
            }
          </button>

          <button
            (click)="setTab('billing')"
            [ngClass]="activeTab() === 'billing' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 shadow-lg shadow-amber-500/10' : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'"
            class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center gap-2 whitespace-nowrap">
            <span class="material-icons text-base">payments</span>
            Financeiro SaaS
            @if (billingStats()?.overdueCount) {
              <span class="px-2 py-0.5 text-[10px] font-black rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                {{ billingStats()?.overdueCount }} atrasada(s)
              </span>
            }
          </button>

          <button
            (click)="setTab('backup')"
            [ngClass]="activeTab() === 'backup' ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 shadow-lg shadow-rose-500/10' : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'"
            class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center gap-2 whitespace-nowrap">
            <span class="material-icons text-base">security</span>
            Backups
            @if (savedBackups().length) {
              <span class="px-2 py-0.5 text-[10px] font-black rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {{ savedBackups().length }}
              </span>
            }
          </button>

          <button
            (click)="setTab('profile')"
            [ngClass]="activeTab() === 'profile' ? 'bg-teal-500/10 text-teal-400 border-teal-500/30 shadow-lg shadow-teal-500/10' : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'"
            class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center gap-2 whitespace-nowrap">
            <span class="material-icons text-base">manage_accounts</span>
            Meu Perfil & Segurança
          </button>
        </div>

        <!-- ============================================================== -->
        <!-- ABA 1: CLÍNICAS & ASSINATURAS (SAAS MASTER)                   -->
        <!-- ============================================================== -->
        @if (activeTab() === 'tenants') {
          <div class="space-y-6 animate-fadeIn">
            <!-- Cockpit de Indicadores Globais (4 Cards) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <!-- Card 1: MRR Estimado -->
              <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
                <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none"></div>
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">MRR Estimado</span>
                  <div class="size-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                    <span class="material-icons text-lg">payments</span>
                  </div>
                </div>
                <div class="mt-4">
                  <p class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {{ stats()?.mrrFormatted || 'R$ 0,00' }}
                  </p>
                  <p class="text-xs text-emerald-400 font-medium mt-1 flex items-center gap-1">
                    <span class="material-icons text-xs">trending_up</span>
                    Receita recorrente mensal ativa
                  </p>
                </div>
              </div>

              <!-- Card 2: Total de Clínicas -->
              <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
                <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-cyan-500/10 rounded-full blur-xl pointer-events-none"></div>
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Total de Clínicas</span>
                  <div class="size-9 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20">
                    <span class="material-icons text-lg">domain</span>
                  </div>
                </div>
                <div class="mt-4">
                  <p class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {{ stats()?.tenantsTotal || 0 }}
                  </p>
                  <div class="flex items-center gap-2 text-xs font-medium mt-1">
                    <span class="text-emerald-400">{{ stats()?.tenantsActive || 0 }} ativas</span>
                    <span class="text-slate-600">·</span>
                    <span class="text-red-400">{{ stats()?.tenantsBlocked || 0 }} bloqueadas</span>
                  </div>
                </div>
              </div>

              <!-- Card 3: Clínicas em Trial -->
              <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
                <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none"></div>
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Período de Testes</span>
                  <div class="size-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                    <span class="material-icons text-lg">hourglass_top</span>
                  </div>
                </div>
                <div class="mt-4">
                  <p class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {{ stats()?.tenantsTrial || 0 }}
                  </p>
                  <p class="text-xs text-amber-400 font-medium mt-1 flex items-center gap-1">
                    <span class="material-icons text-xs">conversion_path</span>
                    Clínicas em Trial (potenciais pagantes)
                  </p>
                </div>
              </div>

              <!-- Card 4: Impacto na Rede -->
              <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
                <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-blue-500/10 rounded-full blur-xl pointer-events-none"></div>
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Uso da Plataforma</span>
                  <div class="size-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
                    <span class="material-icons text-lg">groups</span>
                  </div>
                </div>
                <div class="mt-4">
                  <p class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {{ stats()?.totalPacientes || 0 }}
                  </p>
                  <p class="text-xs text-slate-400 font-medium mt-1">
                    {{ stats()?.totalProfissionais || 0 }} profissionais · {{ stats()?.totalSessoes || 0 }} sessões
                  </p>
                </div>
              </div>

            </div>

            <!-- Filtros e Barra de Busca -->
            <div class="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 shadow-xl flex flex-col md:flex-row items-center gap-4">
              
              <!-- Campo de Busca -->
              <div class="relative flex-1 w-full">
                <span class="material-icons absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-lg">search</span>
                <input
                  type="text"
                  [(ngModel)]="searchQuery"
                  (keyup.enter)="loadTenants()"
                  placeholder="Buscar por nome da clínica, slug ou email do gestor..."
                  class="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>

              <!-- Filtro Status -->
              <div class="flex items-center gap-2 w-full md:w-auto">
                <span class="text-xs font-bold text-slate-400 uppercase whitespace-nowrap">Status:</span>
                <select
                  [(ngModel)]="selectedStatus"
                  (change)="loadTenants()"
                  class="bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-cyan-500">
                  <option value="TODOS">Todos os Status</option>
                  <option value="ATIVO">Apenas Ativas</option>
                  <option value="BLOQUEADO">Apenas Bloqueadas</option>
                </select>
              </div>

              <!-- Filtro Plano -->
              <div class="flex items-center gap-2 w-full md:w-auto">
                <span class="text-xs font-bold text-slate-400 uppercase whitespace-nowrap">Plano:</span>
                <select
                  [(ngModel)]="selectedPlan"
                  (change)="loadTenants()"
                  class="bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-cyan-500">
                  <option value="TODOS">Todos os Planos</option>
                  <option value="MENSAL">Mensal</option>
                  <option value="SEMESTRAL">Semestral</option>
                  <option value="ANUAL">Anual</option>
                  <option value="PRO">Profissional (PRO)</option>
                  <option value="VIP">VIP Vitalício</option>
                  <option value="BASICO">Básico</option>
                  <option value="TRIAL">Trial</option>
                </select>
              </div>

            </div>

            <!-- Tabela / Cards de Clínicas -->
            <div class="bg-slate-900/90 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
              
              @if (loading()) {
                <div class="p-12 text-center text-slate-400 space-y-3">
                  <span class="material-icons animate-spin text-3xl text-cyan-500">sync</span>
                  <p class="text-sm font-medium">Carregando dados das clínicas...</p>
                </div>
              } @else if (tenants().length === 0) {
                <div class="p-12 text-center text-slate-400 space-y-3">
                  <span class="material-icons text-4xl text-slate-600">domain_disabled</span>
                  <p class="text-sm font-medium text-slate-300">Nenhuma clínica encontrada com os filtros selecionados.</p>
                </div>
              } @else {

                <!-- Tabela Desktop -->
                <div class="hidden lg:block overflow-x-auto custom-scrollbar">
                  <table class="w-full text-left text-xs text-slate-300">
                    <thead class="bg-slate-950/80 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800 text-[11px]">
                      <tr>
                        <th class="py-3.5 px-4">Clínica & Gestor</th>
                        <th class="py-3.5 px-4">Plano</th>
                        <th class="py-3.5 px-4">Status</th>
                        <th class="py-3.5 px-4">Pacientes / Usuários</th>
                        <th class="py-3.5 px-4">Período / Trial</th>
                        <th class="py-3.5 px-4 text-right">Ações de Gestão</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-800/60">
                      @for (t of tenants(); track t.id) {
                        <tr class="hover:bg-slate-800/40 transition-colors">
                          
                          <!-- Nome da Clínica -->
                          <td class="py-4 px-4">
                            <div class="flex items-center gap-3">
                              <div class="size-9 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-slate-200 border border-slate-700">
                                {{ (t.name || '?').slice(0, 2).toUpperCase() }}
                              </div>
                              <div>
                                <p class="font-bold text-white text-sm">{{ t.name }}</p>
                                <p class="text-slate-500 text-[11px]">slug: {{ t.slug }} · {{ t.owner?.email || 'Sem email' }}</p>
                              </div>
                            </div>
                          </td>

                          <!-- Plano -->
                          <td class="py-4 px-4">
                            <button
                              type="button"
                              (click)="openPlanModal(t)"
                              class="group px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 transition-all hover:ring-2 hover:ring-cyan-500/50 cursor-pointer text-left"
                              [ngClass]="getPlanBadgeClass(t.plan)"
                              title="Clique para alterar o plano desta clínica">
                              <span>{{ t.plan }}</span>
                              <span class="material-icons text-[12px] opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all">edit</span>
                            </button>
                          </td>

                          <!-- Status -->
                          <td class="py-4 px-4">
                            <span class="px-2.5 py-1 rounded-full text-[11px] font-bold" [ngClass]="getStatusBadgeClass(t.status)">
                              {{ t.status }}
                            </span>
                          </td>

                          <!-- Métricas de Uso -->
                          <td class="py-4 px-4">
                            <div class="space-y-0.5">
                              <p class="font-semibold text-slate-200">{{ t.stats.pacientes }} pacientes</p>
                              <p class="text-slate-500 text-[11px]">{{ t.stats.profissionais }} profissionais · {{ t.stats.sessoes }} sessões</p>
                            </div>
                          </td>

                          <!-- Período / Vencimento -->
                          <td class="py-4 px-4">
                            <div class="flex items-center gap-1.5">
                              @if (t.plan === 'VIP') {
                                <span class="text-amber-400 font-semibold flex items-center gap-1">
                                  <span class="material-icons text-xs">all_inclusive</span>
                                  Vitalício
                                </span>
                              } @else if (t.plan !== 'TRIAL') {
                                <span class="text-emerald-400 font-medium flex items-center gap-1" [title]="'Assinatura ' + t.plan">
                                  <span class="material-icons text-xs text-emerald-400">check_circle</span>
                                  {{ formatPeriodDisplay(t) }}
                                </span>
                              } @else {
                                <span class="font-medium" [ngClass]="getTrialDaysColor(t.trialEndsAt)">
                                  {{ formatTrialDays(t.trialEndsAt) }}
                                </span>
                              }
                            </div>
                            <p class="text-slate-500 text-[10px] mt-0.5">Cadastrada em {{ t.createdAt | date:'dd/MM/yyyy' }}</p>
                          </td>

                          <!-- Ações -->
                          <td class="py-4 px-4 text-right">
                            <div class="flex items-center justify-end gap-1.5">
                              
                              <!-- Entrar como a Clínica (Impersonate) -->
                              <button
                                (click)="impersonate(t)"
                                class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-400 transition-colors"
                                title="Entrar no sistema como esta clínica (Modo Suporte)">
                                <span class="material-icons text-base">support_agent</span>
                              </button>

                              <!-- Prorrogar Trial -->
                              <button
                                (click)="openTrialModal(t)"
                                class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition-colors"
                                title="Prorrogar dias de Trial">
                                <span class="material-icons text-base">more_time</span>
                              </button>

                              <!-- Mudar Plano -->
                              <button
                                (click)="openPlanModal(t)"
                                class="px-2.5 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 hover:text-white border border-cyan-500/30 font-semibold transition-all flex items-center gap-1 text-xs shadow-sm hover:border-cyan-400"
                                title="Alterar plano desta clínica">
                                <span class="material-icons text-sm text-cyan-400">swap_horiz</span>
                                <span>Mudar Plano</span>
                              </button>

                              <!-- Exportar Backup JSON -->
                              <button
                                (click)="exportClinic(t)"
                                class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                                title="Exportar Backup da Clínica (JSON)">
                                <span class="material-icons text-base">cloud_download</span>
                              </button>

                              <!-- Restaurar / Rollback -->
                              <button
                                (click)="openRestoreModal(t)"
                                class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-rose-400 transition-colors"
                                title="Restaurar / Rollback desta Clínica">
                                <span class="material-icons text-base">settings_backup_restore</span>
                              </button>

                              <!-- Bloquear / Desbloquear -->
                              <button
                                (click)="toggleStatus(t)"
                                class="p-2 rounded-xl transition-colors"
                                [ngClass]="t.status === 'ATIVO' ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400' : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400'"
                                [title]="t.status === 'ATIVO' ? 'Bloquear Clínica' : 'Desbloquear Clínica'">
                                <span class="material-icons text-base">{{ t.status === 'ATIVO' ? 'lock' : 'lock_open' }}</span>
                              </button>

                            </div>
                          </td>

                        </tr>
                      }
                    </tbody>
                  </table>
                </div>

                <!-- Cards Mobile -->
                <div class="lg:hidden divide-y divide-slate-800/80">
                  @for (t of tenants(); track t.id) {
                    <div class="p-4 space-y-3">
                      <div class="flex items-start justify-between gap-3">
                        <div>
                          <h4 class="font-bold text-white text-sm">{{ t.name }}</h4>
                          <p class="text-slate-500 text-xs">{{ t.owner?.email || t.slug }}</p>
                        </div>
                        <div class="flex items-center gap-1.5">
                          <button
                            type="button"
                            (click)="openPlanModal(t)"
                            class="group px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 hover:ring-1 hover:ring-cyan-500 transition-all cursor-pointer"
                            [ngClass]="getPlanBadgeClass(t.plan)"
                            title="Clique para alterar o plano desta clínica">
                            <span>{{ t.plan }}</span>
                            <span class="material-icons text-[10px] opacity-70 group-hover:opacity-100">edit</span>
                          </button>
                          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" [ngClass]="getStatusBadgeClass(t.status)">
                            {{ t.status }}
                          </span>
                        </div>
                      </div>

                      <div class="grid grid-cols-2 gap-2 text-xs text-slate-300 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                        <div>
                          <span class="text-slate-500 text-[10px] block">Período / Assinatura</span>
                          @if (t.plan === 'VIP') {
                            <span class="text-amber-400 font-semibold flex items-center gap-1">
                              <span class="material-icons text-xs">all_inclusive</span>
                              Vitalício
                            </span>
                          } @else if (t.plan !== 'TRIAL') {
                            <span class="text-emerald-400 font-medium flex items-center gap-1">
                              <span class="material-icons text-xs text-emerald-400">check_circle</span>
                              {{ formatPeriodDisplay(t) }}
                            </span>
                          } @else {
                            <span [ngClass]="getTrialDaysColor(t.trialEndsAt)">{{ formatTrialDays(t.trialEndsAt) }}</span>
                          }
                        </div>
                        <div>
                          <span class="text-slate-500 text-[10px] block">Cadastro</span>
                          {{ t.createdAt | date:'dd/MM/yyyy' }}
                        </div>
                        <div class="col-span-2 pt-1 border-t border-slate-800 flex justify-between text-slate-400 text-[11px]">
                          <span>{{ t.stats.pacientes }} pacientes</span>
                          <span>{{ t.stats.profissionais }} membros</span>
                          <span>{{ t.stats.sessoes }} sessões</span>
                        </div>
                      </div>

                      <!-- Ações no Mobile -->
                      <div class="grid grid-cols-2 gap-2 pt-1">
                        <button
                          (click)="impersonate(t)"
                          class="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                          <span class="material-icons text-sm text-cyan-400">support_agent</span>
                          Suporte
                        </button>
                        <button
                          (click)="openTrialModal(t)"
                          class="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                          <span class="material-icons text-sm text-amber-400">more_time</span>
                          + Trial
                        </button>
                        <button
                          (click)="openPlanModal(t)"
                          class="px-3 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all">
                          <span class="material-icons text-sm text-cyan-400">swap_horiz</span>
                          Mudar Plano
                        </button>
                        <button
                          (click)="toggleStatus(t)"
                          class="px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                          [ngClass]="getStatusButtonClass(t.status)">
                          <span class="material-icons text-sm">{{ t.status === 'ATIVO' ? 'lock' : 'lock_open' }}</span>
                          {{ t.status === 'ATIVO' ? 'Bloquear' : 'Liberar' }}
                        </button>
                        <button
                          (click)="exportClinic(t)"
                          class="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                          <span class="material-icons text-sm text-emerald-400">cloud_download</span>
                          Backup
                        </button>
                        <button
                          (click)="openRestoreModal(t)"
                          class="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                          <span class="material-icons text-sm text-rose-400">settings_backup_restore</span>
                          Rollback
                        </button>
                      </div>

                    </div>
                  }
                </div>

              }

            </div>
          </div>
        }

        <!-- ============================================================== -->
        <!-- ABA 2: WHATSAPP MULTI-CLÍNICA (EVOLUTION API GATEWAY)         -->
        <!-- ============================================================== -->
        @if (activeTab() === 'whatsapp') {
          <div class="space-y-6 animate-fadeIn">

            <!-- Card Destaque: WhatsApp Oficial da Plataforma (Master / Sistema / 2FA) -->
            <div class="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-teal-950/40 border border-teal-500/30 p-5 sm:p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="flex items-start sm:items-center gap-4">
                <div class="size-12 rounded-2xl bg-teal-500/15 text-teal-400 border border-teal-500/30 flex items-center justify-center shrink-0">
                  <span class="material-icons text-2xl">verified_user</span>
                </div>
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="text-base font-bold text-white">WhatsApp Oficial da Plataforma (Master / 2FA)</h3>
                    @if (masterWhatsAppStatus()?.state === 'open') {
                      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <span class="size-1.5 rounded-full bg-emerald-400"></span>
                        Conectado
                      </span>
                    } @else if (masterWhatsAppStatus()?.state === 'connecting') {
                      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                        Aguardando QR Code
                      </span>
                    } @else {
                      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                        Desconectado
                      </span>
                    }
                  </div>
                  <p class="text-xs text-slate-400 mt-1">
                    Número exclusivo do sistema (<strong>edupsych_master</strong>) usado para enviar códigos 2FA e avisos SaaS — totalmente isolado das clínicas dos clientes.
                  </p>
                  @if (masterWhatsAppStatus()?.ownerPhone) {
                    <p class="text-xs text-teal-300 font-mono mt-1">
                      📱 Aparelho pareado: +{{ masterWhatsAppStatus()?.ownerPhone }}
                    </p>
                  }
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  (click)="openMasterQrModal()"
                  class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-teal-600/20 transition-all">
                  <span class="material-icons text-sm">qr_code_scanner</span>
                  <span>{{ masterWhatsAppStatus()?.state === 'open' ? 'Ver QR / Reconectar' : 'Conectar WhatsApp Master' }}</span>
                </button>
                <button
                  type="button"
                  (click)="restartMasterWhatsApp()"
                  class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-400 border border-slate-700 transition-colors"
                  title="Reiniciar instância Master">
                  <span class="material-icons text-base">restart_alt</span>
                </button>
                @if (masterWhatsAppStatus()?.state === 'open') {
                  <button
                    type="button"
                    (click)="disconnectMasterWhatsApp()"
                    class="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
                    title="Desconectar WhatsApp Master">
                    <span class="material-icons text-base">logout</span>
                  </button>
                }
              </div>
            </div>
            
            <!-- Cockpit da Evolution API (4 Cards) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <!-- Card 1: Status do Servidor Evolution -->
              <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
                <div class="absolute -right-4 -bottom-4 w-24 h-24 rounded-full blur-xl pointer-events-none"
                  [ngClass]="gatewayStatus()?.health?.online ? 'bg-emerald-500/10' : 'bg-red-500/10'"></div>
                
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Gateway Evolution</span>
                  <div class="size-9 rounded-xl flex items-center justify-center border"
                    [ngClass]="gatewayStatus()?.health?.online ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'">
                    <span class="material-icons text-lg">router</span>
                  </div>
                </div>

                <div class="mt-4">
                  <div class="flex items-center gap-2">
                    <span class="size-2.5 rounded-full"
                      [ngClass]="gatewayStatus()?.health?.online ? 'bg-emerald-400 animate-pulse' : 'bg-red-500'"></span>
                    <p class="text-xl sm:text-2xl font-black text-white tracking-tight">
                      {{ gatewayStatus()?.health?.online ? 'ONLINE' : 'OFFLINE' }}
                    </p>
                  </div>
                  <p class="text-xs text-slate-400 font-mono mt-1">
                    Porta 8080 · {{ gatewayStatus()?.health?.version || 'v2' }} · {{ gatewayStatus()?.health?.latencyMs || 0 }}ms
                  </p>
                </div>
              </div>

              <!-- Card 2: Instâncias Conectadas -->
              <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
                <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-cyan-500/10 rounded-full blur-xl pointer-events-none"></div>
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Instâncias Ativas</span>
                  <div class="size-9 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20">
                    <span class="material-icons text-lg">phonelink_ring</span>
                  </div>
                </div>
                <div class="mt-4">
                  <p class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {{ gatewayStatus()?.counts?.open || 0 }}
                    <span class="text-sm font-normal text-slate-500">/ {{ gatewayStatus()?.counts?.total || 0 }} criadas</span>
                  </p>
                  <p class="text-xs text-emerald-400 font-medium mt-1">
                    {{ gatewayStatus()?.counts?.open || 0 }} conectadas no WhatsApp
                  </p>
                </div>
              </div>

              <!-- Card 3: Clínicas Elegíveis (PRO e VIP) -->
              <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
                <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none"></div>
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Planos com WhatsApp</span>
                  <div class="size-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                    <span class="material-icons text-lg">verified</span>
                  </div>
                </div>
                <div class="mt-4">
                  <p class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {{ eligibleClinicsCount() }}
                  </p>
                  <p class="text-xs text-slate-400 font-medium mt-1">
                    Clínicas autorizadas (Planos PRO e VIP)
                  </p>
                </div>
              </div>

              <!-- Card 4: Atalho Evolution Manager -->
              <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl flex flex-col justify-between">
                <div>
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Gerenciador Nativo</span>
                    <div class="size-9 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center border border-slate-700">
                      <span class="material-icons text-lg">open_in_new</span>
                    </div>
                  </div>
                  <p class="text-xs text-slate-400 mt-2">
                    Acesso direto ao painel web nativo da Evolution API no navegador.
                  </p>
                </div>
                
                <div class="pt-3">
                  <a
                    [href]="evolutionManagerUrl()"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="w-full px-3 py-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-slate-700">
                    <span class="material-icons text-sm">settings</span>
                    Abrir Evolution Manager
                  </a>
                </div>
              </div>

            </div>

            <!-- Filtros e Barra de Busca para Instâncias -->
            <div class="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 shadow-xl flex flex-col md:flex-row items-center gap-4">
              
              <!-- Busca -->
              <div class="relative flex-1 w-full">
                <span class="material-icons absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-lg">search</span>
                <input
                  type="text"
                  [(ngModel)]="whatsappSearch"
                  placeholder="Buscar clínica por nome, slug ou identificador da instância..."
                  class="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <!-- Filtro Plano -->
              <div class="flex items-center gap-2 w-full md:w-auto">
                <span class="text-xs font-bold text-slate-400 uppercase whitespace-nowrap">Plano:</span>
                <select
                  [(ngModel)]="whatsappPlanFilter"
                  class="bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500">
                  <option value="TODOS">Todos os Planos</option>
                  <option value="ELEGIVEIS">Apenas PRO e VIP</option>
                  <option value="PRO">Plano PRO</option>
                  <option value="VIP">Plano VIP</option>
                  <option value="BASICO">Básico (Sem WhatsApp)</option>
                  <option value="TRIAL">Trial</option>
                </select>
              </div>

              <!-- Filtro Conexão -->
              <div class="flex items-center gap-2 w-full md:w-auto">
                <span class="text-xs font-bold text-slate-400 uppercase whitespace-nowrap">Conexão:</span>
                <select
                  [(ngModel)]="whatsappStateFilter"
                  class="bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500">
                  <option value="TODOS">Todos os Estados</option>
                  <option value="open">Conectadas (open)</option>
                  <option value="connecting">Aguardando QR Code</option>
                  <option value="close">Desconectadas (close)</option>
                  <option value="not_provisioned">Não Provisionadas</option>
                </select>
              </div>

            </div>

            <!-- Tabela / Cards de Instâncias por Clínica -->
            <div class="bg-slate-900/90 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
              
              @if (whatsappLoading()) {
                <div class="p-12 text-center text-slate-400 space-y-3">
                  <span class="material-icons animate-spin text-3xl text-emerald-500">sync</span>
                  <p class="text-sm font-medium">Consultando instâncias no gateway Evolution API...</p>
                </div>
              } @else if (filteredWhatsappInstances().length === 0) {
                <div class="p-12 text-center text-slate-400 space-y-3">
                  <span class="material-icons text-4xl text-slate-600">speaker_notes_off</span>
                  <p class="text-sm font-medium text-slate-300">Nenhuma instância encontrada com os filtros selecionados.</p>
                </div>
              } @else {

                <!-- Tabela Desktop -->
                <div class="hidden lg:block overflow-x-auto custom-scrollbar">
                  <table class="w-full text-left text-xs text-slate-300">
                    <thead class="bg-slate-950/80 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800 text-[11px]">
                      <tr>
                        <th class="py-3.5 px-4">Clínica & Plano</th>
                        <th class="py-3.5 px-4">Instância Evolution</th>
                        <th class="py-3.5 px-4">Status no WhatsApp</th>
                        <th class="py-3.5 px-4">Número Pareado</th>
                        <th class="py-3.5 px-4">IA & Atendimento</th>
                        <th class="py-3.5 px-4 text-right">Ações da Instância</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-800/60">
                      @for (inst of filteredWhatsappInstances(); track inst.tenantId) {
                        <tr class="hover:bg-slate-800/40 transition-colors">
                          
                          <!-- Clínica & Plano -->
                          <td class="py-4 px-4">
                            <div class="flex items-center gap-3">
                              <div class="size-9 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-slate-200 border border-slate-700">
                                {{ (inst.tenantName || '?').slice(0, 2).toUpperCase() }}
                              </div>
                              <div>
                                <p class="font-bold text-white text-sm">{{ inst.tenantName }}</p>
                                <div class="flex items-center gap-1.5 mt-0.5">
                                  <button
                                    type="button"
                                    (click)="openPlanModalFromWhatsApp(inst)"
                                    class="group px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 hover:ring-1 hover:ring-cyan-500 transition-all cursor-pointer"
                                    [ngClass]="getPlanBadgeClass(inst.plan)"
                                    title="Clique para alterar o plano desta clínica">
                                    <span>{{ inst.plan }}</span>
                                    <span class="material-icons text-[10px] opacity-60 group-hover:opacity-100">edit</span>
                                  </button>
                                  @if (!inst.eligible) {
                                    <button
                                      type="button"
                                      (click)="openPlanModalFromWhatsApp(inst)"
                                      class="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-0.5 hover:underline cursor-pointer"
                                      title="Clique para fazer upgrade e liberar o WhatsApp">
                                      <span class="material-icons text-xs">lock</span>
                                      Upgrade necessário
                                    </button>
                                  }
                                </div>
                              </div>
                            </div>
                          </td>

                          <!-- Instância Evolution -->
                          <td class="py-4 px-4">
                            <div class="font-mono text-xs text-slate-200 font-bold bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 inline-block">
                              {{ inst.instanceName }}
                            </div>
                          </td>

                          <!-- Status de Conexão -->
                          <td class="py-4 px-4">
                            <span class="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5"
                              [ngClass]="getWhatsappStateBadge(inst.state)">
                              @if (inst.state === 'open') {
                                <span class="size-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                Conectado
                              } @else if (inst.state === 'connecting') {
                                <span class="size-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                                Aguardando QR
                              } @else if (inst.state === 'close') {
                                <span class="size-1.5 rounded-full bg-red-400"></span>
                                Desconectado
                              } @else if (inst.state === 'not_provisioned') {
                                <span class="size-1.5 rounded-full bg-slate-400"></span>
                                Não Criado
                              } @else {
                                {{ inst.state }}
                              }
                            </span>
                          </td>

                          <!-- Número Pareado -->
                          <td class="py-4 px-4">
                            @if (inst.ownerPhone) {
                              <div class="space-y-0.5">
                                <p class="font-bold text-slate-200 font-mono text-xs">+{{ inst.ownerPhone }}</p>
                                @if (inst.profileName) {
                                  <p class="text-[11px] text-slate-500 truncate max-w-[150px]">{{ inst.profileName }}</p>
                                }
                              </div>
                            } @else {
                              <span class="text-slate-500 text-xs italic">Nenhum aparelho pareado</span>
                            }
                          </td>

                          <!-- IA & Atendimento -->
                          <td class="py-4 px-4">
                            <div class="space-y-0.5">
                              @if (inst.aiEnabled) {
                                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  IA Ativa
                                </span>
                              } @else {
                                <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-400">
                                  IA Desligada
                                </span>
                              }
                              <p class="text-[11px] text-slate-500 mt-1">{{ inst.conversationsCount }} conversas registradas</p>
                            </div>
                          </td>

                          <!-- Ações -->
                          <td class="py-4 px-4 text-right">
                            <div class="flex items-center justify-end gap-1.5">
                              
                              <!-- Gerar / Ver QR Code -->
                              <button
                                (click)="openQrModal(inst)"
                                [disabled]="!inst.eligible"
                                class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
                                title="Ver QR Code na tela para escanear">
                                <span class="material-icons text-sm text-emerald-400">qr_code_scanner</span>
                                QR Code
                              </button>

                              <!-- Reiniciar Instância -->
                              <button
                                (click)="restartInstance(inst)"
                                [disabled]="!inst.isProvisioned"
                                class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 hover:text-cyan-400 transition-colors"
                                title="Reiniciar conexão da instância">
                                <span class="material-icons text-base">restart_alt</span>
                              </button>

                              <!-- Desconectar (Logout) -->
                              @if (inst.state === 'open') {
                                <button
                                  (click)="disconnectInstance(inst)"
                                  class="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                                  title="Desconectar WhatsApp (Logout)">
                                  <span class="material-icons text-base">logout</span>
                                </button>
                              }

                              <!-- Provisionar caso ainda não exista -->
                              @if (!inst.isProvisioned && inst.eligible) {
                                <button
                                  (click)="provisionInstance(inst)"
                                  class="px-2.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white transition-all text-xs font-bold flex items-center gap-1 shadow-md shadow-cyan-600/20"
                                  title="Criar instância na Evolution API">
                                  <span class="material-icons text-sm">add_link</span>
                                  Criar
                                </button>
                              }

                            </div>
                          </td>

                        </tr>
                      }
                    </tbody>
                  </table>
                </div>

                <!-- Cards Mobile para Instâncias -->
                <div class="lg:hidden divide-y divide-slate-800/80">
                  @for (inst of filteredWhatsappInstances(); track inst.tenantId) {
                    <div class="p-4 space-y-3">
                      <div class="flex items-start justify-between gap-3">
                        <div>
                          <h4 class="font-bold text-white text-sm">{{ inst.tenantName }}</h4>
                          <p class="text-xs font-mono text-slate-400">instância: {{ inst.instanceName }}</p>
                        </div>
                        <span class="px-2.5 py-1 rounded-full text-[11px] font-bold" [ngClass]="getWhatsappStateBadge(inst.state)">
                          {{ inst.state === 'open' ? 'Conectado' : (inst.state === 'connecting' ? 'Aguardando QR' : 'Desconectado') }}
                        </span>
                      </div>

                      <div class="grid grid-cols-2 gap-2 text-xs text-slate-300 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                        <div>
                          <span class="text-slate-500 text-[10px] block">Plano</span>
                          <button
                            type="button"
                            (click)="openPlanModalFromWhatsApp(inst)"
                            class="font-bold flex items-center gap-1 hover:underline cursor-pointer"
                            [ngClass]="inst.eligible ? 'text-emerald-400' : 'text-slate-400'"
                            title="Clique para alterar o plano desta clínica">
                            <span>{{ inst.plan }}</span>
                            <span class="material-icons text-[11px] opacity-70">edit</span>
                          </button>
                        </div>
                        <div>
                          <span class="text-slate-500 text-[10px] block">Aparelho</span>
                          {{ inst.ownerPhone ? '+' + inst.ownerPhone : 'Não pareado' }}
                        </div>
                      </div>

                      <div class="flex items-center gap-2 pt-1">
                        <button
                          (click)="openQrModal(inst)"
                          [disabled]="!inst.eligible"
                          class="flex-1 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-700">
                          <span class="material-icons text-sm text-emerald-400">qr_code_scanner</span>
                          Ver QR Code
                        </button>
                        <button
                          (click)="restartInstance(inst)"
                          [disabled]="!inst.isProvisioned"
                          class="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 rounded-xl text-xs font-semibold flex items-center justify-center">
                          <span class="material-icons text-sm">restart_alt</span>
                        </button>
                        @if (inst.state === 'open') {
                          <button
                            (click)="disconnectInstance(inst)"
                            class="px-3 py-2 bg-red-500/10 text-red-400 rounded-xl text-xs font-semibold flex items-center justify-center">
                            <span class="material-icons text-sm">logout</span>
                          </button>
                        }
                      </div>

                    </div>
                  }
                </div>

              }

            </div>
          </div>
        }

      </div>

      <!-- ============================================================== -->
      <!-- MODAL 1: PRORROGAR TRIAL                                      -->
      <!-- ============================================================== -->
      @if (trialModalOpen()) {
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div class="flex items-center justify-between">
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span class="material-icons text-amber-400 text-xl">more_time</span>
                Prorrogar Trial da Clínica
              </h3>
              <button (click)="trialModalOpen.set(false)" class="text-slate-400 hover:text-white">
                <span class="material-icons">close</span>
              </button>
            </div>

            <p class="text-xs text-slate-400">
              Selecione quantos dias de teste gratuito deseja conceder para a clínica
              <strong class="text-white">{{ selectedTenant()?.name }}</strong>:
            </p>

            <div class="grid grid-cols-3 gap-3">
              @for (d of [7, 14, 30]; track d) {
                <button
                  (click)="trialDays.set(d)"
                  [ngClass]="trialDays() === d ? 'bg-amber-500 text-slate-950 font-black shadow-lg shadow-amber-500/20' : 'bg-slate-800 text-slate-200'"
                  class="py-3 rounded-xl text-sm font-bold border border-slate-700/80 transition-all flex flex-col items-center justify-center gap-0.5">
                  <span>+{{ d }}</span>
                  <span class="text-[10px] uppercase tracking-wider font-semibold opacity-80">dias</span>
                </button>
              }
            </div>

            <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                (click)="trialModalOpen.set(false)"
                class="px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition-colors">
                Cancelar
              </button>
              <button
                (click)="confirmTrialExtension()"
                [disabled]="actionLoading()"
                class="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2">
                @if (actionLoading()) {
                  <span class="material-icons text-sm animate-spin">sync</span>
                }
                Confirmar Extensão
              </button>
            </div>
          </div>
        </div>
      }

      <!-- ============================================================== -->
      <!-- MODAL 2: MUDAR PLANO DA CLÍNICA                                -->
      <!-- ============================================================== -->
      @if (planModalOpen()) {
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            
            <!-- Cabeçalho do Modal -->
            <div class="flex items-center justify-between pb-3 border-b border-slate-800">
              <div class="flex items-center gap-3">
                <div class="size-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center">
                  <span class="material-icons text-xl">swap_horiz</span>
                </div>
                <div>
                  <h3 class="text-base font-bold text-white flex items-center gap-2">
                    Alterar Plano da Clínica
                  </h3>
                  <div class="flex items-center gap-2 mt-0.5">
                    <span class="text-xs text-slate-300 font-semibold truncate max-w-[200px]">{{ selectedTenant()?.name }}</span>
                    <span class="text-slate-600">·</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" [ngClass]="getPlanBadgeClass(selectedTenant()?.plan || '')">
                      Atual: {{ selectedTenant()?.plan }}
                    </span>
                  </div>
                </div>
              </div>
              <button (click)="planModalOpen.set(false)" class="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors">
                <span class="material-icons">close</span>
              </button>
            </div>

            <p class="text-xs text-slate-400">
              Selecione o plano desejado para a clínica <strong class="text-white">{{ selectedTenant()?.name }}</strong>.
              A alteração é aplicada imediatamente no banco e os módulos sincronizados.
            </p>

            <!-- Aviso sobre recursos do plano selecionado -->
            @if (isPlanWithWhatsApp(newPlanCode())) {
              <div class="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-start gap-2.5 text-xs text-emerald-300">
                <span class="material-icons text-base text-emerald-400 shrink-0 mt-0.5">check_circle</span>
                <span><strong>Recursos Completos:</strong> O plano <strong>{{ newPlanCode() }}</strong> libera automação de WhatsApp via Evolution API, assistente IA e anamneses ilimitadas.</span>
              </div>
            } @else {
              <div class="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-2.5 text-xs text-amber-300">
                <span class="material-icons text-base text-amber-400 shrink-0 mt-0.5">info</span>
                <span><strong>Atenção:</strong> O plano <strong>{{ newPlanCode() }}</strong> não inclui automação de WhatsApp. Instâncias ativas serão desconectadas.</span>
              </div>
            }

            <!-- Seletor de Planos -->
            <div class="space-y-2 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
              @for (p of availablePlans; track p.code) {
                <button
                  type="button"
                  (click)="newPlanCode.set(p.code)"
                  [ngClass]="newPlanCode() === p.code ? 'border-cyan-500 bg-cyan-500/10 ring-1 ring-cyan-500/40' : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'"
                  class="w-full p-3 rounded-xl border flex items-center justify-between transition-all text-left group">
                  <div class="flex items-start gap-3">
                    <div class="size-5 rounded-full border mt-0.5 flex items-center justify-center transition-all shrink-0"
                      [ngClass]="newPlanCode() === p.code ? 'border-cyan-400 bg-cyan-500' : 'border-slate-700 bg-slate-900 group-hover:border-slate-600'">
                      @if (newPlanCode() === p.code) {
                        <div class="size-2 rounded-full bg-slate-950"></div>
                      }
                    </div>
                    <div>
                      <div class="flex items-center gap-2">
                        <p class="text-sm font-bold text-white">{{ p.name }}</p>
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold" [ngClass]="p.badgeClass">
                          {{ p.badge }}
                        </span>
                        @if (p.hasWhatsApp) {
                          <span class="text-[10px] text-emerald-400 flex items-center gap-0.5" title="WhatsApp Incluso">
                            <span class="material-icons text-xs">chat</span>
                            WhatsApp
                          </span>
                        }
                      </div>
                      <p class="text-[11px] text-slate-400 mt-0.5">{{ p.desc }}</p>
                    </div>
                  </div>
                  <span class="text-xs font-bold text-cyan-400 font-mono shrink-0 ml-2">{{ p.price }}</span>
                </button>
              }
            </div>

            <!-- Botões de Ação -->
            <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                (click)="planModalOpen.set(false)"
                class="px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition-colors">
                Cancelar
              </button>
              <button
                type="button"
                (click)="confirmPlanChange()"
                [disabled]="actionLoading()"
                class="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-cyan-600/20 flex items-center gap-2 disabled:opacity-50">
                @if (actionLoading()) {
                  <span class="material-icons text-sm animate-spin">sync</span>
                } @else {
                  <span class="material-icons text-sm">check</span>
                }
                Confirmar Alteração para {{ newPlanCode() }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- ============================================================== -->
      <!-- MODAL 3: PAREAMENTO QR CODE DO WHATSAPP                       -->
      <!-- ============================================================== -->
      @if (qrModalOpen()) {
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div class="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            
            <div class="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                  <span class="material-icons text-emerald-400 text-xl">qr_code_2</span>
                  Conexão WhatsApp
                </h3>
                <p class="text-xs text-slate-400 mt-0.5">
                  Clínica: <strong class="text-slate-200">{{ selectedInstanceForQr()?.tenantName }}</strong>
                </p>
              </div>
              <button (click)="qrModalOpen.set(false)" class="text-slate-400 hover:text-white">
                <span class="material-icons">close</span>
              </button>
            </div>

            <!-- Conteúdo Central do QR Code -->
            <div class="text-center py-2 space-y-4">
              
              @if (qrLoading()) {
                <div class="py-12 space-y-3">
                  <span class="material-icons animate-spin text-4xl text-emerald-400">sync</span>
                  <p class="text-xs text-slate-400 font-medium">Gerando QR Code da Evolution API...</p>
                </div>
              } @else if (qrData()?.state === 'open') {
                
                <!-- Já conectado com sucesso -->
                <div class="p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl space-y-3">
                  <div class="size-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                    <span class="material-icons text-3xl">verified</span>
                  </div>
                  <h4 class="text-sm font-bold text-white">Aparelho Conectado com Sucesso!</h4>
                  <p class="text-xs text-slate-300">
                    A instância <code class="font-mono text-emerald-300">{{ qrData()?.instanceName }}</code> está ativa e recebendo mensagens normalmente.
                  </p>
                </div>

              } @else if (qrData()?.base64) {
                
                <!-- Imagem do QR Code -->
                <div class="inline-block p-4 bg-white rounded-2xl shadow-xl mx-auto border border-slate-200">
                  <img
                    [src]="qrData()?.base64"
                    alt="QR Code WhatsApp"
                    class="size-60 object-contain mx-auto"
                  />
                </div>

                <div class="space-y-1.5 text-xs text-slate-400 max-w-xs mx-auto">
                  <p class="font-semibold text-slate-200 flex items-center justify-center gap-1">
                    <span class="material-icons text-xs text-emerald-400">smartphone</span>
                    Instruções para Parear:
                  </p>
                  <ol class="text-left text-[11px] space-y-1 list-decimal list-inside text-slate-400">
                    <li>Abra o WhatsApp no celular da clínica;</li>
                    <li>Toque em <strong>Configurações</strong> &gt; <strong>Aparelhos Conectados</strong>;</li>
                    <li>Toque em <strong>Conectar um Aparelho</strong> e aponte a câmera.</li>
                  </ol>
                </div>

              } @else {
                
                <div class="p-6 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                  <span class="material-icons text-3xl text-amber-400">info</span>
                  <p class="text-xs text-slate-300">
                    {{ qrData()?.error || 'Aguardando o gateway gerar o código de pareamento...' }}
                  </p>
                </div>

              }

            </div>

            <!-- Rodapé do Modal -->
            <div class="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                (click)="refreshQrCode()"
                [disabled]="qrLoading()"
                class="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors">
                <span class="material-icons text-sm" [class.animate-spin]="qrLoading()">refresh</span>
                Atualizar QR Code
              </button>

              <button
                (click)="qrModalOpen.set(false)"
                class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-600/20">
                Concluído
              </button>
            </div>

          </div>
        </div>
      }

      <!-- ============================================================== -->
      <!-- ABA 3: FINANCEIRO & FATURAMENTO SAAS (PAGAMENTOS DAS CLÍNICAS) -->
      <!-- ============================================================== -->
      @if (activeTab() === 'billing') {
        <div class="space-y-6 animate-fadeIn">

          <!-- Banner / Card de Status da Conta de Recebimento SaaS -->
          <div class="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-amber-950/20 border border-slate-800 shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 relative overflow-hidden">
            <div class="absolute -right-10 -top-10 w-40 h-40 bg-amber-500/5 rounded-full blur-2xl pointer-events-none"></div>

            <div class="flex items-start gap-4 z-10">
              <div class="size-12 sm:size-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/5">
                <span class="material-icons text-2xl sm:text-3xl">account_balance</span>
              </div>
              <div class="space-y-1.5">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="text-base sm:text-lg font-black text-white tracking-tight">Conta de Recebimento SaaS</h3>
                  @if (billingConfig()?.pixKey) {
                    <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <span class="material-icons text-xs">check_circle</span>
                      PIX Configurado
                    </span>
                  } @else {
                    <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                      <span class="material-icons text-xs">warning</span>
                      Chave PIX Pendente
                    </span>
                  }
                  @if (billingConfig()?.gatewayProvider === 'infinitepay' && billingConfig()?.infiniteTag) {
                    <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <span class="material-icons text-xs">verified</span>
                      InfinitePay: &#36;{{ billingConfig()?.infiniteTag }} (Pix 0% + Cartão 12x)
                    </span>
                  } @else if (billingConfig()?.gatewayProvider && billingConfig()?.gatewayProvider !== 'none') {
                    <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 uppercase">
                      <span class="material-icons text-xs">bolt</span>
                      Gateway {{ billingConfig()?.gatewayProvider }}
                    </span>
                  }
                </div>

                <div class="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  @if (billingConfig()?.pixKey) {
                    <div class="flex items-center gap-2 flex-wrap">
                      <span>Chave PIX ({{ billingConfig()?.pixKeyType }}): <strong class="text-white font-mono bg-slate-950/70 px-2 py-0.5 rounded border border-slate-800">{{ billingConfig()?.pixKey }}</strong></span>
                      <span class="text-slate-600 hidden sm:inline">•</span>
                      <span>Favorecido: <strong class="text-slate-200">{{ billingConfig()?.beneficiaryName || 'EduPsych Pro' }}</strong></span>
                      @if (billingConfig()?.bankName) {
                        <span class="text-slate-600 hidden sm:inline">•</span>
                        <span>{{ billingConfig()?.bankName }} (Ag: {{ billingConfig()?.bankAgency }} / Conta: {{ billingConfig()?.bankAccount }})</span>
                      }
                    </div>
                  } @else {
                    <p class="text-slate-400">
                      Cadastre a Chave PIX e dados bancários da sua conta para que as clínicas recebam suas instruções de pagamento automaticamente nas faturas e mensagens de WhatsApp.
                    </p>
                  }
                </div>
              </div>
            </div>

            <div class="flex items-center gap-3 w-full lg:w-auto shrink-0 justify-end z-10">
              <button
                (click)="openConfigModal()"
                class="w-full lg:w-auto px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all shadow-xl shadow-amber-500/20">
                <span class="material-icons text-base">settings</span>
                Configurar Conta de Recebimento
              </button>
            </div>
          </div>

          <!-- Cockpit de Indicadores Financeiros Globais (4 Cards) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <!-- Card 1: Receita Confirmada / Paga -->
            <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
              <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Receita Recebida</span>
                <div class="size-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                  <span class="material-icons text-lg">check_circle</span>
                </div>
              </div>
              <div class="mt-4">
                <span class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {{ billingStats()?.totalReceivedFormatted || 'R$ 0,00' }}
                </span>
                <p class="text-xs text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                  <span class="material-icons text-sm">verified</span>
                  {{ billingStats()?.paidCount || 0 }} faturas quitadas
                </p>
              </div>
            </div>

            <!-- Card 2: A Receber (Ciclo Vigente) -->
            <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
              <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-cyan-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">A Receber (Ciclo)</span>
                <div class="size-9 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20">
                  <span class="material-icons text-lg">schedule</span>
                </div>
              </div>
              <div class="mt-4">
                <span class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {{ billingStats()?.totalPendingFormatted || 'R$ 0,00' }}
                </span>
                <p class="text-xs text-cyan-400 mt-1 font-semibold flex items-center gap-1">
                  <span class="material-icons text-sm">hourglass_top</span>
                  {{ billingStats()?.pendingCount || 0 }} cobranças pendentes
                </p>
              </div>
            </div>

            <!-- Card 3: Inadimplência / Atrasadas -->
            <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
              <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-rose-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Inadimplência</span>
                <div class="size-9 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20">
                  <span class="material-icons text-lg">report_problem</span>
                </div>
              </div>
              <div class="mt-4">
                <span class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {{ billingStats()?.totalOverdueFormatted || 'R$ 0,00' }}
                </span>
                <p class="text-xs text-rose-400 mt-1 font-semibold flex items-center gap-1">
                  <span class="material-icons text-sm">warning</span>
                  {{ billingStats()?.overdueCount || 0 }} faturas vencidas
                </p>
              </div>
            </div>

            <!-- Card 4: MRR Ativo da Plataforma -->
            <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
              <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">MRR Contratado</span>
                <div class="size-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                  <span class="material-icons text-lg">trending_up</span>
                </div>
              </div>
              <div class="mt-4">
                <span class="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {{ billingStats()?.mrrFormatted || 'R$ 0,00' }}
                </span>
                <p class="text-xs text-amber-400 mt-1 font-semibold flex items-center gap-1">
                  <span class="material-icons text-sm">credit_card</span>
                  Receita mensal recorrente
                </p>
              </div>
            </div>

          </div>

          <!-- Barra de Ações, Filtros e Busca -->
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
            
            <!-- Campo de Busca -->
            <div class="relative flex-1 max-w-md">
              <span class="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-lg">search</span>
              <input
                type="text"
                [(ngModel)]="billingSearch"
                (ngModelChange)="loadBilling()"
                placeholder="Buscar por clínica, gestor ou código..."
                class="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/50 transition-colors"
              />
              @if (billingSearch) {
                <button
                  (click)="billingSearch = ''; loadBilling()"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  <span class="material-icons text-base">close</span>
                </button>
              }
            </div>

            <!-- Filtros Rápidos de Status -->
            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                (click)="billingStatusFilter = 'TODAS'; loadBilling()"
                [class]="billingStatusFilter === 'TODAS'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'"
                class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5">
                Todas ({{ billingStats()?.totalCount || 0 }})
              </button>

              <button
                (click)="billingStatusFilter = 'PENDENTE'; loadBilling()"
                [class]="billingStatusFilter === 'PENDENTE'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'"
                class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5">
                <span class="size-1.5 rounded-full bg-cyan-400"></span>
                Pendentes ({{ billingStats()?.pendingCount || 0 }})
              </button>

              <button
                (click)="billingStatusFilter = 'PAGA'; loadBilling()"
                [class]="billingStatusFilter === 'PAGA'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'"
                class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5">
                <span class="size-1.5 rounded-full bg-emerald-400"></span>
                Pagas ({{ billingStats()?.paidCount || 0 }})
              </button>

              <button
                (click)="billingStatusFilter = 'VENCIDA'; loadBilling()"
                [class]="billingStatusFilter === 'VENCIDA'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'"
                class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5">
                <span class="size-1.5 rounded-full bg-rose-400"></span>
                Vencidas ({{ billingStats()?.overdueCount || 0 }})
              </button>
            </div>

            <!-- Botão Nova Fatura Manual -->
            <button
              (click)="openNewInvoiceModal()"
              class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all shrink-0">
              <span class="material-icons text-base">add_card</span>
              Nova Fatura Manual
            </button>

          </div>

          <!-- Tabela de Faturas das Clínicas -->
          <div class="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden shadow-2xl">
            @if (billingLoading()) {
              <div class="py-16 text-center space-y-3">
                <div class="size-10 rounded-full border-2 border-amber-500 border-t-transparent animate-spin mx-auto"></div>
                <p class="text-xs text-slate-400 font-medium">Carregando cobranças e faturas...</p>
              </div>
            } @else if (filteredInvoices().length === 0) {
              <div class="py-16 text-center space-y-3">
                <div class="size-14 rounded-2xl bg-slate-800/80 text-slate-500 flex items-center justify-center mx-auto">
                  <span class="material-icons text-2xl">receipt_long</span>
                </div>
                <h3 class="text-sm font-bold text-slate-200">Nenhuma fatura encontrada</h3>
                <p class="text-xs text-slate-400 max-w-sm mx-auto">
                  Não há cobranças que correspondam aos filtros selecionados. Você pode emitir uma fatura manual para qualquer clínica.
                </p>
                <button
                  (click)="openNewInvoiceModal()"
                  class="mt-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors inline-flex items-center gap-2">
                  <span class="material-icons text-sm">add_card</span>
                  Emitir Fatura Agora
                </button>
              </div>
            } @else {
              <div class="overflow-x-auto custom-scrollbar">
                <table class="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr class="border-b border-slate-800 bg-slate-950/40 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                      <th class="py-3.5 px-4">Clínica & Gestor</th>
                      <th class="py-3.5 px-4">Plano</th>
                      <th class="py-3.5 px-4">Valor</th>
                      <th class="py-3.5 px-4">Vencimento</th>
                      <th class="py-3.5 px-4">Status</th>
                      <th class="py-3.5 px-4">Forma</th>
                      <th class="py-3.5 px-4 text-right">Ações Rápidas</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-800/60 text-slate-300">
                    @for (inv of filteredInvoices(); track inv.id) {
                      <tr class="hover:bg-slate-800/30 transition-colors group">
                        
                        <!-- Clínica & Gestor -->
                        <td class="py-3 px-4">
                          <div class="flex items-center gap-3">
                            <div class="size-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-cyan-500/20 border border-slate-700 flex items-center justify-center text-white font-extrabold text-xs shrink-0 shadow-inner">
                              {{ inv.tenantName.substring(0, 2).toUpperCase() }}
                            </div>
                            <div class="min-w-0">
                              <p class="font-bold text-white group-hover:text-amber-400 transition-colors truncate text-xs sm:text-sm">
                                {{ inv.tenantName }}
                              </p>
                              <p class="text-[11px] text-slate-400 truncate">
                                {{ inv.owner?.name || 'Gestor não atribuído' }} 
                                @if (inv.owner?.email) {
                                  <span class="text-slate-600">·</span> {{ inv.owner?.email }}
                                }
                              </p>
                            </div>
                          </div>
                        </td>

                        <!-- Plano -->
                        <td class="py-3 px-4 whitespace-nowrap">
                          <span
                            [class]="getPlanBadgeClass(inv.planCode)"
                            class="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider">
                            {{ inv.planCode }}
                          </span>
                        </td>

                        <!-- Valor -->
                        <td class="py-3 px-4 whitespace-nowrap">
                          <span class="font-extrabold text-white text-sm">
                            {{ inv.amountFormatted }}
                          </span>
                        </td>

                        <!-- Vencimento -->
                        <td class="py-3 px-4 whitespace-nowrap">
                          <div>
                            <p class="font-semibold text-xs text-slate-200">
                              {{ inv.dueDate | date:'dd/MM/yyyy' }}
                            </p>
                            @if (inv.paidAt) {
                              <p class="text-[10px] text-emerald-400 flex items-center gap-0.5">
                                <span class="material-icons text-[11px]">check</span> Pago em {{ inv.paidAt | date:'dd/MM' }}
                              </p>
                            } @else if (inv.status === 'VENCIDA') {
                              <p class="text-[10px] text-rose-400 font-bold">
                                Vencida
                              </p>
                            } @else {
                              <p class="text-[10px] text-slate-400">
                                A vencer
                              </p>
                            }
                          </div>
                        </td>

                        <!-- Status -->
                        <td class="py-3 px-4 whitespace-nowrap">
                          <span
                            [class]="getInvoiceStatusBadgeClass(inv.status)"
                            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                            @if (inv.status === 'PAGA') {
                              <span class="size-1.5 rounded-full bg-emerald-400"></span>
                            } @else if (inv.status === 'PENDENTE') {
                              <span class="size-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                            } @else {
                              <span class="size-1.5 rounded-full bg-rose-400 animate-pulse"></span>
                            }
                            {{ inv.status }}
                          </span>
                        </td>

                        <!-- Forma / Provedor -->
                        <td class="py-3 px-4 whitespace-nowrap">
                          <span class="text-xs text-slate-400 uppercase font-medium flex items-center gap-1">
                            <span class="material-icons text-sm text-slate-500">payments</span>
                            {{ inv.paymentMethod }}
                          </span>
                        </td>

                        <!-- Ações Rápidas -->
                        <td class="py-3 px-4 text-right whitespace-nowrap">
                          <div class="inline-flex items-center gap-1.5 justify-end">
                            
                            <!-- Botão Link de Pagamento (se gerado via InfinitePay / Gateway) -->
                            @if (inv.paymentUrl) {
                              <a
                                [href]="inv.paymentUrl"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500 text-cyan-400 hover:text-white border border-cyan-500/30 transition-all text-xs font-bold flex items-center gap-1 shadow-sm"
                                title="Abrir link oficial de pagamento InfinitePay (Cartão até 12x ou Pix)">
                                <span class="material-icons text-sm">open_in_new</span>
                                Link
                              </a>
                              <button
                                (click)="copyPaymentUrl(inv.paymentUrl)"
                                class="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white transition-colors border border-slate-700/60"
                                title="Copiar link de pagamento">
                                <span class="material-icons text-sm">link</span>
                              </button>
                            }

                            <!-- Botão Baixa Manual -->
                            @if (inv.status !== 'PAGA') {
                              <button
                                (click)="openConfirmPaymentModal(inv)"
                                class="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/30 transition-all text-xs font-bold flex items-center gap-1 shadow-sm"
                                title="Confirmar pagamento / Dar baixa manual">
                                <span class="material-icons text-sm">verified</span>
                                Dar Baixa
                              </button>
                            }

                            <!-- Botão Cobrar via WhatsApp -->
                            @if (inv.status !== 'PAGA') {
                              <button
                                (click)="sendWhatsAppReminder(inv)"
                                [disabled]="reminderLoadingId() === inv.id"
                                class="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 transition-all text-xs font-bold flex items-center gap-1"
                                title="Enviar lembrete amigável de cobrança via WhatsApp (Evolution API)">
                                <span class="material-icons text-sm" [class.animate-spin]="reminderLoadingId() === inv.id">
                                  {{ reminderLoadingId() === inv.id ? 'sync' : 'chat' }}
                                </span>
                                Cobrar
                              </button>
                            }

                            <!-- Botão Copiar PIX Copia e Cola -->
                            @if (inv.pixCopiaECola) {
                              <button
                                (click)="copyPixCode(inv.pixCopiaECola)"
                                class="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors border border-slate-700/60"
                                title="Copiar código PIX Copia e Cola">
                                <span class="material-icons text-sm">content_copy</span>
                              </button>
                            }

                            <!-- Botão Excluir Fatura -->
                            <button
                              (click)="deleteInvoice(inv)"
                              class="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors border border-slate-700/60"
                              title="Excluir fatura">
                              <span class="material-icons text-sm">delete_outline</span>
                            </button>

                          </div>
                        </td>

                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>

        </div>
      }

      <!-- ============================================================== -->
      <!-- ABA 4: BACKUPS, SEGURANÇA & ROLLBACK MULTI-TENANT             -->
      <!-- ============================================================== -->
      @if (activeTab() === 'backup') {
        <div class="space-y-6 animate-fadeIn">
          
          <!-- Cockpit de Proteção (4 Cards) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <!-- Card 1: Dump Global do Banco -->
            <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
              <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-rose-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Banco Global</span>
                <div class="size-9 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20">
                  <span class="material-icons text-lg">storage</span>
                </div>
              </div>
              <div class="mt-4">
                <p class="text-2xl sm:text-3xl font-black text-white tracking-tight">PostgreSQL</p>
                <p class="text-xs text-rose-400 font-medium mt-1">Docker KVM / SQLite Local</p>
              </div>
            </div>

            <!-- Card 2: Clínicas no SaaS -->
            <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
              <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-cyan-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Clínicas no SaaS</span>
                <div class="size-9 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20">
                  <span class="material-icons text-lg">domain</span>
                </div>
              </div>
              <div class="mt-4">
                <p class="text-2xl sm:text-3xl font-black text-white tracking-tight">{{ tenants().length }}</p>
                <p class="text-xs text-slate-400 font-medium mt-1">Snapshots isolados por Tenant</p>
              </div>
            </div>

            <!-- Card 3: Snapshots Salvos no Servidor -->
            <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
              <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Snapshots em Disco</span>
                <div class="size-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                  <span class="material-icons text-lg">folder_zip</span>
                </div>
              </div>
              <div class="mt-4">
                <p class="text-2xl sm:text-3xl font-black text-white tracking-tight">{{ savedBackups().length }}</p>
                <p class="text-xs text-emerald-400 font-medium mt-1">Backups e Pre-Restores</p>
              </div>
            </div>

            <!-- Card 4: Salvaguarda Pré-Rollback -->
            <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-5 border border-slate-800 shadow-xl">
              <div class="absolute -right-4 -bottom-4 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Blindagem Preventiva</span>
                <div class="size-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                  <span class="material-icons text-lg">history</span>
                </div>
              </div>
              <div class="mt-4">
                <p class="text-xl sm:text-2xl font-black text-amber-300 tracking-tight">Ativa (100%)</p>
                <p class="text-xs text-slate-400 font-medium mt-1">Snapshot preventivo automático</p>
              </div>
            </div>

          </div>

          <!-- Bloco 1: Ações Rápidas de Segurança Global -->
          <div class="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <div class="size-10 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20">
                  <span class="material-icons text-xl">backup</span>
                </div>
                <div>
                  <h3 class="font-extrabold text-white text-base">Dump Global do Banco de Dados</h3>
                  <p class="text-slate-400 text-xs mt-0.5">
                    Exporta o banco inteiro (PostgreSQL em produção ou SQLite local) para armazenamento externo frio.
                  </p>
                </div>
              </div>

              <button
                type="button"
                (click)="downloadDbDump()"
                [disabled]="dbDumpLoading()"
                class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-rose-600/20 active:scale-95 transition-all flex items-center gap-2 whitespace-nowrap">
                <span class="material-icons text-base" [class.animate-spin]="dbDumpLoading()">
                  {{ dbDumpLoading() ? 'sync' : 'download' }}
                </span>
                Baixar Dump Completo (.sql)
              </button>
            </div>
          </div>

          <!-- Bloco 2: Gestão de Snapshots por Clínica -->
          <div class="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 space-y-5">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 class="font-extrabold text-white text-base flex items-center gap-2">
                  <span class="material-icons text-cyan-400 text-lg">medical_services</span>
                  Backups e Restauração Isolada por Clínica
                </h3>
                <p class="text-slate-400 text-xs mt-0.5">
                  Gere snapshots portáteis (.json) por clínica para salvar dados de pacientes, prontuários, laudos e agendamentos.
                </p>
              </div>

              <div class="relative w-full md:w-72">
                <span class="material-icons absolute left-3 top-2.5 text-slate-500 text-sm">search</span>
                <input
                  type="text"
                  [(ngModel)]="backupClinicSearch"
                  placeholder="Buscar clínica..."
                  class="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-cyan-500/50"
                />
              </div>
            </div>

            <!-- Lista de Clínicas para Backup -->
            <div class="overflow-x-auto custom-scrollbar">
              <table class="w-full text-left text-xs">
                <thead class="text-slate-500 uppercase tracking-wider text-[10px] bg-slate-950/60 border-y border-slate-800">
                  <tr>
                    <th class="py-3 px-4">Clínica / Gestor</th>
                    <th class="py-3 px-4">Plano</th>
                    <th class="py-3 px-4">Volume Clínico</th>
                    <th class="py-3 px-4 text-right">Ações de Segurança</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/60">
                  @for (t of filteredBackupTenants(); track t.id) {
                    <tr class="hover:bg-slate-800/30 transition-colors">
                      <td class="py-3 px-4">
                        <p class="font-bold text-white text-sm">{{ t.name }}</p>
                        <p class="text-slate-500 text-[11px] font-mono">{{ t.slug }} · {{ t.owner?.email || 'Sem email' }}</p>
                      </td>
                      <td class="py-3 px-4">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" [ngClass]="getPlanBadgeClass(t.plan)">
                          {{ t.plan }}
                        </span>
                      </td>
                      <td class="py-3 px-4">
                        <span class="text-slate-300 font-semibold">{{ t.stats.pacientes }} pacientes</span>
                        <span class="text-slate-500 text-[11px]"> · {{ t.stats.sessoes }} sessões</span>
                      </td>
                      <td class="py-3 px-4 text-right">
                        <div class="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            (click)="exportClinic(t)"
                            class="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border border-emerald-500/30 font-bold transition-all flex items-center gap-1.5 shadow-sm">
                            <span class="material-icons text-sm">cloud_download</span>
                            Fazer Backup
                          </button>

                          <button
                            type="button"
                            (click)="openRestoreModal(t)"
                            class="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/30 font-bold transition-all flex items-center gap-1.5 shadow-sm">
                            <span class="material-icons text-sm">settings_backup_restore</span>
                            Restaurar / Rollback
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <!-- Bloco 3: Arquivos Armazenados no Servidor -->
          <div class="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="font-extrabold text-white text-base flex items-center gap-2">
                  <span class="material-icons text-emerald-400 text-lg">inventory_2</span>
                  Histórico de Snapshots no Servidor
                </h3>
                <p class="text-slate-400 text-xs mt-0.5">
                  Snapshots salvos automaticamente na pasta do servidor durante exportações e antes de rollbacks.
                </p>
              </div>

              <button
                type="button"
                (click)="loadBackups()"
                class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 transition-colors">
                <span class="material-icons text-sm" [class.animate-spin]="backupLoading()">refresh</span>
                Atualizar Lista
              </button>
            </div>

            @if (savedBackups().length === 0) {
              <div class="p-8 text-center rounded-2xl bg-slate-950/40 border border-slate-800/80 text-slate-500 text-xs">
                Nenhum snapshot armazenado no disco do servidor ainda.
              </div>
            } @else {
              <div class="overflow-x-auto custom-scrollbar">
                <table class="w-full text-left text-xs">
                  <thead class="text-slate-500 uppercase tracking-wider text-[10px] bg-slate-950/60 border-y border-slate-800">
                    <tr>
                      <th class="py-3 px-4">Nome do Arquivo</th>
                      <th class="py-3 px-4">Tipo</th>
                      <th class="py-3 px-4">Tamanho</th>
                      <th class="py-3 px-4">Data / Hora</th>
                      <th class="py-3 px-4 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-800/60">
                    @for (file of savedBackups(); track file.filename) {
                      <tr class="hover:bg-slate-800/30 transition-colors">
                        <td class="py-3 px-4 font-mono text-slate-200">
                          {{ file.filename }}
                        </td>
                        <td class="py-3 px-4">
                          @if (file.type === 'pre_restore') {
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                              Pre-Rollback Preventivo
                            </span>
                          } @else {
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              Snapshot Clínica
                            </span>
                          }
                        </td>
                        <td class="py-3 px-4 text-slate-400 font-mono">
                          {{ file.sizeFormatted }}
                        </td>
                        <td class="py-3 px-4 text-slate-400">
                          {{ file.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}
                        </td>
                        <td class="py-3 px-4 text-right">
                          <button
                            type="button"
                            (click)="downloadBackupFile(file)"
                            class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 ml-auto transition-colors">
                            <span class="material-icons text-sm">download</span>
                            Baixar
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }

          </div>

        </div>
      }

      <!-- ============================================================== -->
      <!-- ABA 5: MEU PERFIL & SEGURANÇA (SUPERADMIN MASTER)             -->
      <!-- ============================================================== -->
      @if (activeTab() === 'profile') {
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fadeIn">
          
          <!-- Card 1: Dados Cadastrais e WhatsApp para 2FA -->
          <div class="rounded-3xl bg-slate-900/70 border border-slate-800 p-6 shadow-xl space-y-5">
            <div class="flex items-center gap-3 pb-4 border-b border-slate-800">
              <div class="size-10 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center border border-teal-500/20">
                <span class="material-icons text-xl">person</span>
              </div>
              <div>
                <h3 class="text-base font-bold text-white">Dados do Administrador Master</h3>
                <p class="text-xs text-slate-400">Gerencie suas informações sem precisar de uma clínica vinculada.</p>
              </div>
            </div>

            <div class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Nome Completo</label>
                <input
                  type="text"
                  [(ngModel)]="profileName"
                  placeholder="Seu nome completo"
                  class="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:border-teal-500 outline-none transition-colors" />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">E-mail de Acesso</label>
                <input
                  type="email"
                  [(ngModel)]="profileEmail"
                  placeholder="seu@email.com"
                  class="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:border-teal-500 outline-none transition-colors" />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Celular / WhatsApp (para 2FA)
                </label>
                <input
                  type="text"
                  [(ngModel)]="profilePhone"
                  placeholder="Ex: 5511999999999"
                  class="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white font-mono focus:border-teal-500 outline-none transition-colors" />
                <p class="text-[11px] text-slate-500 mt-1.5">
                  💡 Informe com DDD (ex: 5594999999999) para receber códigos de verificação 2FA diretamente no seu WhatsApp.
                </p>
              </div>

              <button
                type="button"
                (click)="saveMasterProfile()"
                [disabled]="savingProfile()"
                class="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-sm font-bold transition-all shadow-lg shadow-teal-600/20 flex items-center justify-center gap-2">
                @if (savingProfile()) {
                  <span class="material-icons text-base animate-spin">refresh</span>
                  <span>Salvando...</span>
                } @else {
                  <span class="material-icons text-base">save</span>
                  <span>Salvar Dados do Perfil</span>
                }
              </button>
            </div>
          </div>

          <!-- Card 2: Alterar Senha & Autenticação em Duas Etapas (2FA) -->
          <div class="space-y-6">
            
            <!-- Alterar Senha -->
            <div class="rounded-3xl bg-slate-900/70 border border-slate-800 p-6 shadow-xl space-y-4">
              <div class="flex items-center gap-3 pb-3 border-b border-slate-800">
                <div class="size-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                  <span class="material-icons text-xl">lock_reset</span>
                </div>
                <div>
                  <h3 class="text-base font-bold text-white">Alterar Senha de Acesso</h3>
                  <p class="text-xs text-slate-400">Atualize sua senha master periodicamente.</p>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="sm:col-span-2">
                  <label class="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Senha Atual</label>
                  <input
                    type="password"
                    [(ngModel)]="profileCurrentPassword"
                    placeholder="••••••••"
                    class="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:border-amber-500 outline-none" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Nova Senha</label>
                  <input
                    type="password"
                    [(ngModel)]="profileNewPassword"
                    placeholder="Mínimo 6 caracteres"
                    class="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:border-amber-500 outline-none" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Confirmar Nova Senha</label>
                  <input
                    type="password"
                    [(ngModel)]="profileConfirmPassword"
                    placeholder="Repita a nova senha"
                    class="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:border-amber-500 outline-none" />
                </div>
              </div>

              <button
                type="button"
                (click)="saveMasterPassword()"
                [disabled]="savingPassword()"
                class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2">
                <span class="material-icons text-base text-amber-400">key</span>
                <span>{{ savingPassword() ? 'Atualizando senha...' : 'Atualizar Senha' }}</span>
              </button>
            </div>

            <!-- 2FA Google Authenticator -->
            <div class="rounded-3xl bg-slate-900/70 border border-slate-800 p-6 shadow-xl space-y-4">
              <div class="flex items-center justify-between pb-3 border-b border-slate-800">
                <div class="flex items-center gap-3">
                  <div class="size-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                    <span class="material-icons text-xl">verified_user</span>
                  </div>
                  <div>
                    <h3 class="text-base font-bold text-white">Autenticação em Duas Etapas (2FA)</h3>
                    <p class="text-xs text-slate-400">Configure o Google Authenticator ou use E-mail/WhatsApp.</p>
                  </div>
                </div>
                @if (auth.user()?.twoFactorEnabled && auth.user()?.twoFactorMethod === 'TOTP') {
                  <span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    App TOTP Ativo
                  </span>
                } @else {
                  <span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    E-mail / WhatsApp
                  </span>
                }
              </div>

              @if (auth.user()?.twoFactorEnabled && auth.user()?.twoFactorMethod === 'TOTP') {
                <p class="text-xs text-slate-300">
                  Sua conta Master está protegida com o <strong>Google Authenticator</strong>.
                </p>
                @if (showDisable2FAForm()) {
                  <div class="space-y-3 p-4 rounded-2xl bg-slate-950 border border-slate-800">
                    <label class="block text-xs font-bold text-slate-400">Digite sua senha atual para desativar o Google Authenticator:</label>
                    <input
                      type="password"
                      [(ngModel)]="disable2FAPassword"
                      placeholder="Sua senha atual"
                      class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white outline-none" />
                    <div class="flex gap-2">
                      <button
                        type="button"
                        (click)="confirmDisableMaster2FA()"
                        [disabled]="disabling2FA() || !disable2FAPassword"
                        class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-50">
                        {{ disabling2FA() ? 'Desativando...' : 'Confirmar' }}
                      </button>
                      <button
                        type="button"
                        (click)="showDisable2FAForm.set(false); disable2FAPassword = ''"
                        class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">
                        Cancelar
                      </button>
                    </div>
                  </div>
                } @else {
                  <button
                    type="button"
                    (click)="showDisable2FAForm.set(true)"
                    class="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-bold">
                    Desativar Google Authenticator
                  </button>
                }
              } @else {
                @if (!setup2FAData()) {
                  <button
                    type="button"
                    (click)="startMaster2FASetup()"
                    [disabled]="loading2FASetup()"
                    class="w-full py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all">
                    <span class="material-icons text-base">qr_code_2</span>
                    <span>{{ loading2FASetup() ? 'Gerando QR Code...' : 'Ativar Google Authenticator (App)' }}</span>
                  </button>
                } @else {
                  <div class="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-4 text-center">
                    <p class="text-xs text-slate-300">Escaneie o QR Code no aplicativo <strong>Google Authenticator</strong>:</p>
                    <img [src]="setup2FAData()?.qrCodeUrl" alt="QR Code 2FA" class="size-40 mx-auto rounded-xl bg-white p-2 object-contain" />
                    <p class="text-[11px] text-slate-400 font-mono break-all">Chave: {{ setup2FAData()?.secret }}</p>
                    <div class="flex gap-2">
                      <input
                        type="text"
                        maxlength="6"
                        [(ngModel)]="confirm2FACode"
                        placeholder="Código 6 dígitos"
                        class="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-center font-mono text-white outline-none" />
                      <button
                        type="button"
                        (click)="confirmMaster2FASetup()"
                        [disabled]="confirming2FA() || !confirm2FACode || confirm2FACode.length < 6"
                        class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50">
                        {{ confirming2FA() ? 'Validando...' : 'Ativar' }}
                      </button>
                      <button
                        type="button"
                        (click)="setup2FAData.set(null); confirm2FACode = ''"
                        class="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">
                        Cancelar
                      </button>
                    </div>
                  </div>
                }
              }
            </div>

          </div>

        </div>
      }

      <!-- ============================================================== -->
      <!-- MODAL: DAR BAIXA MANUAL / CONFIRMAR PAGAMENTO                 -->
      <!-- ============================================================== -->
      @if (confirmPaymentModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div class="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
            
            <div class="flex items-center justify-between pb-3 border-b border-slate-800">
              <div class="flex items-center gap-2 text-emerald-400">
                <div class="size-8 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                  <span class="material-icons text-lg">verified</span>
                </div>
                <h3 class="font-bold text-white text-base">Confirmar Pagamento Manual</h3>
              </div>
              <button
                (click)="confirmPaymentModalOpen.set(false)"
                class="text-slate-500 hover:text-slate-300 p-1">
                <span class="material-icons text-lg">close</span>
              </button>
            </div>

            <!-- Resumo da Fatura -->
            <div class="p-4 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-2">
              <div class="flex justify-between items-center">
                <span class="text-xs text-slate-400">Clínica:</span>
                <span class="text-xs font-bold text-white">{{ selectedInvoiceForPay()?.tenantName }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-xs text-slate-400">Plano:</span>
                <span class="text-xs font-bold text-cyan-400">{{ selectedInvoiceForPay()?.planCode }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-xs text-slate-400">Valor da Fatura:</span>
                <span class="text-base font-black text-emerald-400">{{ selectedInvoiceForPay()?.amountFormatted }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-xs text-slate-400">Vencimento Original:</span>
                <span class="text-xs text-slate-300">{{ selectedInvoiceForPay()?.dueDate | date:'dd/MM/yyyy' }}</span>
              </div>
            </div>

            <!-- Forma de Pagamento e Notas -->
            <div class="space-y-4 text-xs">
              <div>
                <label class="block text-slate-400 font-semibold mb-1.5">Forma de Recebimento</label>
                <div class="grid grid-cols-2 gap-2">
                  @for (m of ['PIX', 'TRANSFERENCIA', 'CARTAO', 'DINHEIRO']; track m) {
                    <button
                      type="button"
                      (click)="paymentMethodInput.set($any(m))"
                      [class]="paymentMethodInput() === m
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'"
                      class="py-2 px-3 rounded-xl border text-center transition-all">
                      {{ m }}
                    </button>
                  }
                </div>
              </div>

              <div>
                <label class="block text-slate-400 font-semibold mb-1.5">Observações / Comprovante (opcional)</label>
                <textarea
                  [(ngModel)]="paymentNotesInput"
                  rows="2"
                  placeholder="Ex: Pagamento confirmado via comprovante WhatsApp Banco Inter..."
                  class="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/50 resize-none">
                </textarea>
              </div>

              <div class="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300/90 space-y-1">
                <p class="font-bold flex items-center gap-1">
                  <span class="material-icons text-xs">info</span>
                  Efeito Automático da Baixa:
                </p>
                <p>
                  A fatura será marcada como <strong>PAGA</strong>, a assinatura da clínica será prorrogada por mais <strong>30 dias</strong> e a clínica será reativada caso estivesse suspensa.
                </p>
              </div>
            </div>

            <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                (click)="confirmPaymentModalOpen.set(false)"
                class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors">
                Cancelar
              </button>
              <button
                type="button"
                (click)="executeConfirmPayment()"
                [disabled]="confirmPayLoading()"
                class="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-1.5">
                <span class="material-icons text-sm" [class.animate-spin]="confirmPayLoading()">
                  {{ confirmPayLoading() ? 'sync' : 'verified' }}
                </span>
                Confirmar Baixa
              </button>
            </div>

          </div>
        </div>
      }

      <!-- ============================================================== -->
      <!-- MODAL: NOVA FATURA MANUAL                                      -->
      <!-- ============================================================== -->
      @if (newInvoiceModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div class="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
            
            <div class="flex items-center justify-between pb-3 border-b border-slate-800">
              <div class="flex items-center gap-2 text-amber-400">
                <div class="size-8 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                  <span class="material-icons text-lg">add_card</span>
                </div>
                <h3 class="font-bold text-white text-base">Nova Fatura Manual</h3>
              </div>
              <button
                (click)="newInvoiceModalOpen.set(false)"
                class="text-slate-500 hover:text-slate-300 p-1">
                <span class="material-icons text-lg">close</span>
              </button>
            </div>

            <div class="space-y-4 text-xs">
              
              <!-- Seleção de Clínica -->
              <div>
                <label class="block text-slate-400 font-semibold mb-1">Clínica Beneficiária *</label>
                <select
                  [(ngModel)]="newInvoiceTenantId"
                  class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50">
                  @for (t of tenants(); track t.id) {
                    <option [value]="t.id">{{ t.name }} ({{ t.plan }})</option>
                  }
                </select>
              </div>

              <!-- Seleção de Plano e Valor -->
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-slate-400 font-semibold mb-1">Plano</label>
                  <select
                    [(ngModel)]="newInvoicePlan"
                    (ngModelChange)="onNewInvoicePlanChange()"
                    class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50">
                    <option value="MENSAL">Mensal (R$ 127/mês)</option>
                    <option value="SEMESTRAL">Semestral (R$ 594 - R$ 99/mês)</option>
                    <option value="ANUAL">Anual (R$ 828 - R$ 69/mês)</option>
                    <option value="PRO">Profissional Legado (R$ 147/mês)</option>
                    <option value="BASICO">Básico Legado (R$ 79/mês)</option>
                    <option value="VIP">VIP Vitalício (R$ 297)</option>
                  </select>
                </div>

                <div>
                  <label class="block text-slate-400 font-semibold mb-1">Valor (R$)</label>
                  <input
                    type="number"
                    [(ngModel)]="newInvoiceAmount"
                    class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50 font-bold"
                  />
                </div>
              </div>

              <!-- Data de Vencimento -->
              <div>
                <label class="block text-slate-400 font-semibold mb-1">Data de Vencimento</label>
                <input
                  type="date"
                  [(ngModel)]="newInvoiceDueDate"
                  class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <!-- Observações -->
              <div>
                <label class="block text-slate-400 font-semibold mb-1">Observações Internas</label>
                <input
                  type="text"
                  [(ngModel)]="newInvoiceNotes"
                  placeholder="Ex: Mensalidade referente ao ciclo Outubro/2026"
                  class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50"
                />
              </div>

            </div>

            <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                (click)="newInvoiceModalOpen.set(false)"
                class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors">
                Cancelar
              </button>
              <button
                type="button"
                (click)="executeCreateManualInvoice()"
                [disabled]="createInvoiceLoading()"
                class="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-lg shadow-amber-500/20 flex items-center gap-1.5">
                <span class="material-icons text-sm" [class.animate-spin]="createInvoiceLoading()">
                  {{ createInvoiceLoading() ? 'sync' : 'add_card' }}
                </span>
                Gerar Fatura
              </button>
            </div>

          </div>
        </div>
      }

      <!-- ============================================================== -->
      <!-- MODAL: CONFIGURAÇÃO DE CONTA DE RECEBIMENTO SAAS                -->
      <!-- ============================================================== -->
      @if (configModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div class="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-6 my-8">
            
            <!-- Cabeçalho do Modal -->
            <div class="flex items-start justify-between pb-4 border-b border-slate-800">
              <div class="flex items-center gap-3">
                <div class="size-11 rounded-2xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 text-amber-400 shrink-0">
                  <span class="material-icons text-2xl">account_balance</span>
                </div>
                <div>
                  <h3 class="font-extrabold text-white text-lg tracking-tight">Conta de Recebimento SaaS</h3>
                  <p class="text-xs text-slate-400 mt-0.5">
                    Dados utilizados para emissão de cobranças e lembretes automáticos de WhatsApp enviados às clínicas.
                  </p>
                </div>
              </div>
              <button
                (click)="configModalOpen.set(false)"
                class="text-slate-500 hover:text-slate-300 p-1.5 rounded-xl hover:bg-slate-800 transition-colors">
                <span class="material-icons text-xl">close</span>
              </button>
            </div>

            <div class="space-y-6 text-xs max-h-[65vh] overflow-y-auto pr-1 custom-scrollbar">

              <!-- SEÇÃO 1: DADOS PIX (Cobrança Principal) -->
              <div class="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-3.5">
                <div class="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                  <span class="material-icons text-base">qr_code_2</span>
                  1. Chave PIX Direta (Essencial)
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label class="block text-slate-400 font-semibold mb-1">Tipo de Chave *</label>
                    <select
                      [(ngModel)]="configPixKeyType"
                      class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50">
                      <option value="CNPJ">CNPJ</option>
                      <option value="CPF">CPF</option>
                      <option value="EMAIL">E-mail</option>
                      <option value="TELEFONE">Telefone</option>
                      <option value="ALEATORIA">Chave Aleatória (EVP)</option>
                    </select>
                  </div>

                  <div class="sm:col-span-2">
                    <label class="block text-slate-400 font-semibold mb-1">Chave PIX *</label>
                    <input
                      type="text"
                      [(ngModel)]="configPixKey"
                      placeholder="Ex: 51.984.732/0001-40 ou financeiro@clinica.com"
                      class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-mono focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-slate-400 font-semibold mb-1">Nome do Favorecido / Razão Social *</label>
                    <input
                      type="text"
                      [(ngModel)]="configBeneficiaryName"
                      placeholder="Ex: EduPsych Pro Gestão Ltda"
                      class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50"
                    />
                  </div>

                  <div>
                    <label class="block text-slate-400 font-semibold mb-1">CPF ou CNPJ do Favorecido</label>
                    <input
                      type="text"
                      [(ngModel)]="configBeneficiaryDoc"
                      placeholder="Ex: 51.984.732/0001-40"
                      class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                </div>
              </div>

              <!-- SEÇÃO 2: DADOS BANCÁRIOS (TED / DEPÓSITO) -->
              <div class="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-3.5">
                <div class="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
                  <span class="material-icons text-base">account_balance</span>
                  2. Dados da Conta Bancária (TED / Depósito)
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-slate-400 font-semibold mb-1">Banco</label>
                    <input
                      type="text"
                      [(ngModel)]="configBankName"
                      placeholder="Ex: Nubank (260) ou Banco Inter (077)"
                      class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50"
                    />
                  </div>

                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <label class="block text-slate-400 font-semibold mb-1">Agência</label>
                      <input
                        type="text"
                        [(ngModel)]="configBankAgency"
                        placeholder="Ex: 0001"
                        class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50"
                      />
                    </div>
                    <div>
                      <label class="block text-slate-400 font-semibold mb-1">Conta com Dígito</label>
                      <input
                        type="text"
                        [(ngModel)]="configBankAccount"
                        placeholder="Ex: 1234567-8"
                        class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label class="block text-slate-400 font-semibold mb-1">Tipo de Conta</label>
                  <div class="flex items-center gap-3">
                    <label class="inline-flex items-center gap-2 cursor-pointer text-slate-300">
                      <input type="radio" [(ngModel)]="configBankAccountType" value="CORRENTE" class="accent-amber-500" />
                      Conta Corrente (PJ / PF)
                    </label>
                    <label class="inline-flex items-center gap-2 cursor-pointer text-slate-300">
                      <input type="radio" [(ngModel)]="configBankAccountType" value="POUPANCA" class="accent-amber-500" />
                      Conta Poupança
                    </label>
                  </div>
                </div>
              </div>

              <!-- SEÇÃO 3: GATEWAY DE PAGAMENTO (INFINITEPAY / ASAAS / MERCADO PAGO) -->
              <div class="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-3.5">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                    <span class="material-icons text-base">bolt</span>
                    3. Gateway Automatizado (InfinitePay / Asaas / Mercado Pago)
                  </div>
                  <span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                    Opcional
                  </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label class="block text-slate-400 font-semibold mb-1">Provedor Gateway</label>
                    <select
                      [(ngModel)]="configGatewayProvider"
                      class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500/50">
                      <option value="none">Nenhum (PIX Manual Direto)</option>
                      <option value="infinitepay">InfinitePay (Pix 0% + Cartão até 12x)</option>
                      <option value="asaas">Asaas API</option>
                      <option value="mercadopago">Mercado Pago</option>
                    </select>
                  </div>

                  @if (configGatewayProvider() === 'infinitepay') {
                    <div class="sm:col-span-2">
                      <label class="block text-slate-400 font-semibold mb-1">
                        InfiniteTag / Handle
                        <span class="text-amber-400">*</span>
                      </label>
                      <div class="relative">
                        <span class="absolute left-3 top-2.5 text-slate-500 font-bold">$</span>
                        <input
                          type="text"
                          [(ngModel)]="configInfiniteTag"
                          placeholder="seu_usuario (sem o $)"
                          class="w-full pl-7 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-mono text-sm focus:outline-none focus:border-amber-500/50"
                        />
                      </div>
                      <p class="text-[10px] text-slate-500 mt-1">Sua tag de Lojista no app InfinitePay (Pessoa Física CPF ou CNPJ)</p>
                    </div>
                  } @else {
                    <div class="sm:col-span-2">
                      <label class="block text-slate-400 font-semibold mb-1">Chave de API / Access Token</label>
                      <input
                        type="password"
                        [(ngModel)]="configGatewayApiKey"
                        placeholder="Token de produção ou sandbox do gateway"
                        class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-mono focus:outline-none focus:border-amber-500/50"
                      />
                    </div>
                  }
                </div>

                @if (configGatewayProvider() === 'infinitepay') {
                  <div class="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 space-y-1.5">
                    <div class="flex items-center gap-1.5 font-bold text-emerald-400">
                      <span class="material-icons text-sm">verified</span>
                      Modo Lojista CPF / CNPJ — InfinitePay Integrado
                    </div>
                    <p class="text-slate-300 text-[11px] leading-relaxed">
                      • <strong>Pix 100% Taxa Zero:</strong> Você recebe o valor integral sem qualquer desconto ou comissão de transação.<br/>
                      • <strong>Cartão em até 12x:</strong> Repasse de tarifas para a clínica cliente (você recebe líquido integralmente).<br/>
                      • <strong>Compatibilidade:</strong> Funciona perfeitamente em conta Lojista CPF ou CNPJ.
                    </p>
                  </div>

                  <div>
                    <label class="block text-slate-400 font-semibold mb-1">
                      Chave de API / Checkout API Key (Opcional)
                    </label>
                    <input
                      type="password"
                      [(ngModel)]="configGatewayApiKey"
                      placeholder="inchk_... (opcional para webhook integrado)"
                      class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-mono text-sm focus:outline-none focus:border-amber-500/50"
                    />
                    <p class="text-[10px] text-slate-500 mt-1">
                      Opcional. Se não informada, o sistema gera links oficiais dinâmicos via InfiniteTag ($handle) automaticamente.
                    </p>
                  </div>

                  <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                    <p class="text-slate-300 font-semibold">URL de Webhook InfinitePay (Notificação automática de pagamento):</p>
                    <p class="text-cyan-400 font-mono select-all break-all text-[11px]">https://edupsychpro.tech/api/billing/webhook/infinitepay</p>
                  </div>
                }

                @if (configGatewayProvider() !== 'none' && configGatewayProvider() !== 'infinitepay') {
                  <div>
                    <label class="block text-slate-400 font-semibold mb-1">Webhook Secret (Opcional)</label>
                    <input
                      type="text"
                      [(ngModel)]="configGatewayWebhookSecret"
                      placeholder="Segredo para validação de retornos automáticos"
                      class="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-mono focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                }
              </div>

            </div>

            <!-- Rodapé com Botões -->
            <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                (click)="configModalOpen.set(false)"
                class="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors">
                Cancelar
              </button>
              <button
                type="button"
                (click)="saveBillingConfig()"
                [disabled]="savingConfigLoading()"
                class="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-black transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2">
                <span class="material-icons text-base" [class.animate-spin]="savingConfigLoading()">
                  {{ savingConfigLoading() ? 'sync' : 'save' }}
                </span>
                Salvar Configurações
              </button>
            </div>

          </div>
        </div>
      }

      <!-- ============================================================== -->
      <!-- MODAL: RESTAURAR SNAPSHOT / ROLLBACK DE CLÍNICA                -->
      <!-- ============================================================== -->
      @if (restoreModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div class="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
            
            <div class="flex items-center justify-between pb-3 border-b border-slate-800">
              <div class="flex items-center gap-2 text-rose-400">
                <div class="size-8 rounded-xl bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
                  <span class="material-icons text-lg">settings_backup_restore</span>
                </div>
                <div>
                  <h3 class="font-bold text-white text-base">Restauração & Rollback de Clínica</h3>
                  <p class="text-xs text-slate-400">Alvo: {{ selectedTenantForRestore()?.name }}</p>
                </div>
              </div>
              <button
                (click)="restoreModalOpen.set(false)"
                class="text-slate-500 hover:text-slate-300 p-1">
                <span class="material-icons text-lg">close</span>
              </button>
            </div>

            <!-- Aviso de Segurança Preventiva -->
            <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-1.5">
              <div class="flex items-center gap-2 font-bold text-amber-400">
                <span class="material-icons text-base">shield</span>
                Blindagem Preventiva Automática
              </div>
              <p>
                Antes de aplicar qualquer alteração, o sistema gerará <strong>automaticamente um snapshot de segurança</strong> da clínica atual no servidor. Se houver qualquer engano, você poderá reverter.
              </p>
            </div>

            <div class="space-y-4 text-xs">
              
              <!-- Seletor de Arquivo -->
              <div>
                <label class="block text-slate-400 font-semibold mb-1.5">Selecione o arquivo de backup (.json) *</label>
                <input
                  type="file"
                  accept=".json"
                  (change)="onFileSelected($event)"
                  class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-800 file:text-cyan-300 hover:file:bg-slate-700 cursor-pointer"
                />
              </div>

              <!-- Preview dos dados do arquivo selecionado -->
              @if (restoreFileJson()) {
                <div class="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Resumo do Arquivo</span>
                  <div class="grid grid-cols-2 gap-2 text-slate-300">
                    <div>
                      <span class="text-slate-500 block text-[10px]">Clínica Original:</span>
                      <strong class="text-white">{{ restoreFileJson()?.tenant?.name }}</strong>
                    </div>
                    <div>
                      <span class="text-slate-500 block text-[10px]">Data do Snapshot:</span>
                      <strong>{{ restoreFileJson()?.exportedAt | date:'dd/MM/yyyy HH:mm' }}</strong>
                    </div>
                    <div>
                      <span class="text-slate-500 block text-[10px]">Total de Pacientes:</span>
                      <strong class="text-emerald-400">{{ restoreFileJson()?.summary?.totalPacientes || 0 }}</strong>
                    </div>
                    <div>
                      <span class="text-slate-500 block text-[10px]">Total de Prontuários:</span>
                      <strong class="text-cyan-400">{{ restoreFileJson()?.summary?.totalProntuarios || 0 }}</strong>
                    </div>
                  </div>
                </div>
              }

            </div>

            <!-- Botões de Ação -->
            <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                (click)="restoreModalOpen.set(false)"
                class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors">
                Cancelar
              </button>
              <button
                type="button"
                (click)="executeRestore()"
                [disabled]="!restoreFileJson() || restoreLoading()"
                class="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-lg shadow-rose-600/20 flex items-center gap-1.5">
                <span class="material-icons text-sm" [class.animate-spin]="restoreLoading()">
                  {{ restoreLoading() ? 'sync' : 'restore' }}
                </span>
                Executar Rollback
              </button>
            </div>

          </div>
        </div>
      }

    </div>
  `,
  styles: [`
    :host { display: block; }
    .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.98); }
      to { opacity: 1; transform: scale(1); }
    }
    .animate-fadeIn {
      animation: fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
  `]
})
export class SuperAdminDashboardComponent implements OnInit {
  private superAdminService = inject(SuperAdminService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private dialog = inject(DialogService);
  private router = inject(Router);
  auth = inject(AuthService);

  // Navegação de Abas
  activeTab = signal<'tenants' | 'whatsapp' | 'billing' | 'backup' | 'profile'>('tenants');

  // Estado da Aba 5 (Meu Perfil & Segurança Master)
  profileName = '';
  profileEmail = '';
  profilePhone = '';
  savingProfile = signal(false);
  profileCurrentPassword = '';
  profileNewPassword = '';
  profileConfirmPassword = '';
  savingPassword = signal(false);
  loading2FASetup = signal(false);
  setup2FAData = signal<any>(null);
  confirm2FACode = '';
  confirming2FA = signal(false);
  showDisable2FAForm = signal(false);
  disable2FAPassword = '';
  disabling2FA = signal(false);

  // Estado da Aba 1 (Clínicas & SaaS)
  loading = signal(false);
  actionLoading = signal(false);
  stats = signal<SuperAdminStats | null>(null);
  tenants = signal<TenantListItem[]>([]);
  searchQuery = '';
  selectedStatus = 'TODOS';
  selectedPlan = 'TODOS';

  trialModalOpen = signal(false);
  planModalOpen = signal(false);
  selectedTenant = signal<TenantListItem | null>(null);
  trialDays = signal(14);
  newPlanCode = signal('BASICO');

  // Estado da Aba 2 (WhatsApp Gateway Multi-Clínica)
  whatsappLoading = signal(false);
  gatewayStatus = signal<EvolutionGatewayStatus | null>(null);
  masterWhatsAppStatus = signal<{ instanceName: string; state: string; ownerPhone: string | null; profileName: string | null } | null>(null);
  whatsappInstances = signal<ClinicWhatsAppInstance[]>([]);
  whatsappSearch = '';
  whatsappPlanFilter = 'TODOS';
  whatsappStateFilter = 'TODOS';

  qrModalOpen = signal(false);
  selectedInstanceForQr = signal<ClinicWhatsAppInstance | null>(null);
  qrData = signal<WhatsAppQrCodeResponse | null>(null);
  qrLoading = signal(false);

  // Estado da Aba 3 (Financeiro & Faturamento SaaS)
  billingLoading = signal(false);
  billingStats = signal<BillingStats | null>(null);
  billingConfig = signal<SaaSBillingConfig | null>(null);
  invoices = signal<SubscriptionInvoiceItem[]>([]);
  billingSearch = '';
  billingStatusFilter = 'TODAS';

  // Configuração da Conta de Recebimento
  configModalOpen = signal(false);
  savingConfigLoading = signal(false);
  configPixKeyType = signal<'CPF' | 'CNPJ' | 'EMAIL' | 'TELEFONE' | 'ALEATORIA' | string>('CNPJ');
  configPixKey = signal('');
  configBeneficiaryName = signal('');
  configBeneficiaryDoc = signal('');
  configBankName = signal('');
  configBankAgency = signal('');
  configBankAccount = signal('');
  configBankAccountType = signal<'CORRENTE' | 'POUPANCA' | string>('CORRENTE');
  configGatewayProvider = signal<'none' | 'infinitepay' | 'asaas' | 'mercadopago' | string>('none');
  configGatewayApiKey = signal('');
  configGatewayWebhookSecret = signal('');
  configInfiniteTag = signal('');

  // Modais de Faturamento
  confirmPaymentModalOpen = signal(false);
  selectedInvoiceForPay = signal<SubscriptionInvoiceItem | null>(null);
  paymentMethodInput = signal<'PIX' | 'CARTAO' | 'BOLETO' | 'MANUAL'>('PIX');
  paymentNotesInput = signal('');
  confirmPayLoading = signal(false);

  newInvoiceModalOpen = signal(false);
  newInvoiceTenantId = signal('');
  newInvoicePlan = signal('PRO');
  newInvoiceAmount = signal(147);
  newInvoiceDueDate = signal('');
  newInvoiceNotes = signal('');
  newInvoicePaymentMethod = signal('PIX');
  createInvoiceLoading = signal(false);

  reminderLoadingId = signal<string | null>(null);

  // Estado da Aba 4 (Backups & Rollback Multi-Clínica)
  backupLoading = signal(false);
  dbDumpLoading = signal(false);
  savedBackups = signal<SavedBackupFile[]>([]);
  backupClinicSearch = '';
  restoreModalOpen = signal(false);
  selectedTenantForRestore = signal<TenantListItem | null>(null);
  restoreFileJson = signal<any | null>(null);
  restoreFileName = signal('');
  restoreLoading = signal(false);

  availablePlans = [
    {
      code: 'MENSAL',
      name: 'Plano Mensal',
      desc: 'R$ 127/mês (sem fidelidade) · Prontuários, IA e WhatsApp ilimitado',
      price: 'R$ 127,00/mês',
      hasWhatsApp: true,
      badge: 'Popular',
      badgeClass: 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20',
    },
    {
      code: 'SEMESTRAL',
      name: 'Plano Semestral',
      desc: 'R$ 99/mês (R$ 594 faturado a cada 6 meses) · Completo com IA e WhatsApp',
      price: 'R$ 594,00/sem',
      hasWhatsApp: true,
      badge: '22% OFF',
      badgeClass: 'bg-teal-500/10 text-teal-400 border border-teal-500/20',
    },
    {
      code: 'ANUAL',
      name: 'Plano Anual',
      desc: 'R$ 69/mês (R$ 828 faturado por ano) · Super economia com IA e WhatsApp',
      price: 'R$ 828,00/ano',
      hasWhatsApp: true,
      badge: 'Melhor Valor',
      badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    },
    {
      code: 'PRO',
      name: 'Plano Profissional (PRO)',
      desc: 'Acesso completo com múltiplas salas, assistente IA e robô WhatsApp',
      price: 'Profissional',
      hasWhatsApp: true,
      badge: 'Completo',
      badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    },
    {
      code: 'VIP',
      name: 'VIP Vitalício',
      desc: 'Acesso liberado permanentemente sem cobranças · Cortesia / Parceria',
      price: 'Cortesia',
      hasWhatsApp: true,
      badge: 'Vitalício',
      badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    },
    {
      code: 'BASICO',
      name: 'Plano Básico',
      desc: 'Prontuários e anamneses essenciais (sem automação WhatsApp)',
      price: 'Básico',
      hasWhatsApp: false,
      badge: 'Sem WhatsApp',
      badgeClass: 'bg-slate-700/50 text-slate-400 border border-slate-600/30',
    },
    {
      code: 'TRIAL',
      name: 'Período de Testes (Trial)',
      desc: 'Degustação temporária para novos cadastros (sem automação WhatsApp)',
      price: 'Gratuito',
      hasWhatsApp: false,
      badge: 'Demonstração',
      badgeClass: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    },
  ];

  isPlanWithWhatsApp(planCode?: string): boolean {
    if (!planCode) return false;
    const p = planCode.trim().toUpperCase();
    return p === 'MENSAL' || p === 'SEMESTRAL' || p === 'ANUAL' || p === 'PRO' || p === 'VIP';
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }

  ngOnInit() {
    this.loadAll();
    this.loadMasterProfile();
    // Checa status preliminar do gateway para exibir badge
    this.superAdminService.getWhatsAppGatewayStatus().subscribe({
      next: (res) => this.gatewayStatus.set(res),
      error: () => { },
    });
    // Carrega estatísticas financeiras para pré-alimentar badge da aba
    this.superAdminService.getBillingStats().subscribe({
      next: (res) => this.billingStats.set(res),
      error: () => { },
    });
    // Carrega arquivos de backup salvos
    this.loadBackups();
  }

  setTab(tab: 'tenants' | 'whatsapp' | 'billing' | 'backup' | 'profile') {
    this.activeTab.set(tab);
    if (tab === 'whatsapp') {
      this.loadWhatsAppGateway();
    } else if (tab === 'billing') {
      this.loadBilling();
    } else if (tab === 'backup') {
      this.loadBackups();
    } else if (tab === 'profile') {
      this.loadMasterProfile();
    }
  }

  loadMasterProfile() {
    const u = this.auth.user();
    if (u) {
      this.profileName = u.name || '';
      this.profileEmail = u.email || '';
      this.profilePhone = u.phone || '';
    }
  }

  saveMasterProfile() {
    if (!this.profileName.trim() || !this.profileEmail.trim()) {
      this.toast.error('Nome e e-mail são obrigatórios.');
      return;
    }
    this.savingProfile.set(true);
    this.api.put<{ user: any }>('/auth/profile', {
      name: this.profileName.trim(),
      email: this.profileEmail.trim(),
      phone: this.profilePhone.trim() || null,
      phoneIsWhatsApp: !!this.profilePhone.trim(),
    }).subscribe({
      next: (res) => {
        if (res?.user) {
          this.auth.updateUser(res.user);
        }
        this.toast.success('Dados do seu perfil Master atualizados com sucesso!');
        this.savingProfile.set(false);
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao atualizar perfil.');
        this.savingProfile.set(false);
      },
    });
  }

  saveMasterPassword() {
    if (!this.profileCurrentPassword) {
      this.toast.error('Informe sua senha atual.');
      return;
    }
    if (!this.profileNewPassword || this.profileNewPassword.length < 6) {
      this.toast.error('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (this.profileNewPassword !== this.profileConfirmPassword) {
      this.toast.error('As novas senhas não conferem.');
      return;
    }
    this.savingPassword.set(true);
    this.api.put('/auth/password', {
      currentPassword: this.profileCurrentPassword,
      newPassword: this.profileNewPassword,
    }).subscribe({
      next: () => {
        this.toast.success('Senha alterada com sucesso!');
        this.profileCurrentPassword = '';
        this.profileNewPassword = '';
        this.profileConfirmPassword = '';
        this.savingPassword.set(false);
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao alterar senha.');
        this.savingPassword.set(false);
      },
    });
  }

  startMaster2FASetup() {
    this.loading2FASetup.set(true);
    this.api.post('/auth/2fa/setup', {}).subscribe({
      next: (res) => {
        this.setup2FAData.set(res);
        this.loading2FASetup.set(false);
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao gerar QR Code 2FA.');
        this.loading2FASetup.set(false);
      },
    });
  }

  confirmMaster2FASetup() {
    const code = String(this.confirm2FACode).trim();
    if (code.length < 6) return;
    this.confirming2FA.set(true);
    this.api.post('/auth/2fa/confirm-setup', { code }).subscribe({
      next: () => {
        this.auth.updateUser({ twoFactorEnabled: true, twoFactorMethod: 'TOTP' });
        this.setup2FAData.set(null);
        this.confirm2FACode = '';
        this.confirming2FA.set(false);
        this.toast.success('Google Authenticator ativado com sucesso!');
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Código inválido.');
        this.confirming2FA.set(false);
      },
    });
  }

  confirmDisableMaster2FA() {
    if (!this.disable2FAPassword) return;
    this.disabling2FA.set(true);
    this.api.post('/auth/2fa/disable', { password: this.disable2FAPassword }).subscribe({
      next: () => {
        this.auth.updateUser({ twoFactorEnabled: false, twoFactorMethod: 'EMAIL' });
        this.showDisable2FAForm.set(false);
        this.disable2FAPassword = '';
        this.disabling2FA.set(false);
        this.toast.success('Google Authenticator desativado.');
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Senha incorreta.');
        this.disabling2FA.set(false);
      },
    });
  }

  refreshCurrentTab() {
    if (this.activeTab() === 'tenants') {
      this.loadAll();
    } else if (this.activeTab() === 'whatsapp') {
      this.loadWhatsAppGateway();
    } else if (this.activeTab() === 'billing') {
      this.loadBilling();
    } else if (this.activeTab() === 'backup') {
      this.loadBackups();
    }
  }

  // --- MÉTODOS DA ABA 1 (CLÍNICAS) ---

  loadAll() {
    this.loading.set(true);
    this.superAdminService.getStats().subscribe({
      next: (res) => {
        this.stats.set(res);
      },
      error: () => {
        this.toast.error('Erro ao carregar métricas do painel');
      },
    });

    this.loadTenants();
  }

  loadTenants() {
    this.loading.set(true);
    this.superAdminService.getTenants({
      search: this.searchQuery,
      status: this.selectedStatus,
      plan: this.selectedPlan,
    }).subscribe({
      next: (res) => {
        this.tenants.set(res.data);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Erro ao listar clínicas');
        this.loading.set(false);
      },
    });
  }

  formatTrialDays(trialEndsAt: string | null): string {
    if (!trialEndsAt) return 'Trial';
    const diff = new Date(trialEndsAt).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return 'Expirado';
    if (days === 0) return 'Expira hoje';
    return `${days} dias restantes`;
  }

  formatPeriodDisplay(t: TenantListItem): string {
    const plan = (t.plan || 'TRIAL').toUpperCase();
    if (plan === 'VIP') return 'Vitalício';

    // Se estiver em plano pago (MENSAL, SEMESTRAL, ANUAL, PRO, BASICO)
    if (plan !== 'TRIAL') {
      if (t.subscription?.currentPeriodEnd) {
        const end = new Date(t.subscription.currentPeriodEnd);
        const now = new Date();
        const diffMs = end.getTime() - now.getTime();
        const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        const dateStr = end.toLocaleDateString('pt-BR');

        if (days < 0) {
          return `Venceu em ${dateStr}`;
        } else if (days === 0) {
          return `Vence hoje (${dateStr})`;
        } else {
          return `Próx. pgto: ${dateStr} (${days}d)`;
        }
      }
      return 'Plano Ativo';
    }

    return this.formatTrialDays(t.trialEndsAt);
  }

  getTrialDaysColor(trialEndsAt: string | null): string {
    if (!trialEndsAt) return 'text-slate-400';
    const diff = new Date(trialEndsAt).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return 'text-rose-400 font-semibold';
    if (days <= 3) return 'text-amber-400 font-semibold';
    return 'text-cyan-400';
  }

  getPlanBadgeClass(plan: string): string {
    switch (plan) {
      case 'MENSAL': return 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
      case 'SEMESTRAL': return 'bg-teal-500/10 text-teal-400 border border-teal-500/20';
      case 'ANUAL': return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'TRIAL': return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      case 'BASICO': return 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
      case 'PRO': return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'VIP': return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    }
  }

  getStatusBadgeClass(status: string): string {
    return status === 'ATIVO'
      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
      : 'bg-red-500/10 text-red-400 border border-red-500/20';
  }

  getStatusButtonClass(status: string): string {
    return status === 'ATIVO'
      ? 'bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white'
      : 'bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white';
  }

  async toggleStatus(t: TenantListItem) {
    const nextStatus = t.status === 'ATIVO' ? 'BLOQUEADO' : 'ATIVO';
    const isBlocking = nextStatus === 'BLOQUEADO';
    const confirmMsg = isBlocking
      ? `Tem certeza que deseja BLOQUEAR o acesso da clínica "${t.name}"? O WhatsApp dela também será desconectado.`
      : `Deseja DESBLOQUEAR e reativar o acesso da clínica "${t.name}"?`;

    const confirmed = await this.dialog.confirm(
      confirmMsg,
      isBlocking ? 'Bloquear Clínica' : 'Desbloquear Clínica',
      { confirmText: isBlocking ? 'Bloquear' : 'Desbloquear', dangerMode: isBlocking }
    );
    if (!confirmed) return;

    this.superAdminService.updateStatus(t.id, nextStatus).subscribe({
      next: () => {
        this.toast.success(`Clínica ${nextStatus === 'BLOQUEADO' ? 'bloqueada' : 'desbloqueada'} com sucesso`);
        this.loadAll();
        if (this.activeTab() === 'whatsapp') this.loadWhatsAppGateway();
      },
      error: () => {
        this.toast.error('Erro ao alterar status da clínica');
      },
    });
  }

  openTrialModal(t: TenantListItem) {
    this.selectedTenant.set(t);
    this.trialDays.set(14);
    this.trialModalOpen.set(true);
  }

  confirmTrialExtension() {
    const t = this.selectedTenant();
    if (!t) return;

    this.actionLoading.set(true);
    this.superAdminService.extendTrial(t.id, this.trialDays()).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Trial prorrogado com sucesso');
        this.trialModalOpen.set(false);
        this.actionLoading.set(false);
        this.loadAll();
      },
      error: () => {
        this.toast.error('Erro ao prorrogar trial');
        this.actionLoading.set(false);
      },
    });
  }

  openPlanModal(t: TenantListItem) {
    this.selectedTenant.set(t);
    this.newPlanCode.set((t.plan || 'MENSAL').trim().toUpperCase());
    this.planModalOpen.set(true);
  }

  openPlanModalFromWhatsApp(inst: ClinicWhatsAppInstance) {
    const t = this.tenants().find((item) => item.id === inst.tenantId);
    if (t) {
      this.openPlanModal(t);
    } else {
      this.selectedTenant.set({
        id: inst.tenantId,
        name: inst.tenantName,
        slug: inst.tenantSlug,
        plan: inst.plan,
        status: 'ATIVO',
        trialEndsAt: null,
        logoUrl: null,
        createdAt: '',
        updatedAt: '',
        stats: { pacientes: 0, profissionais: 0, sessoes: 0 },
        subscription: null,
        owner: null,
      } as TenantListItem);
      this.newPlanCode.set((inst.plan || 'MENSAL').trim().toUpperCase());
      this.planModalOpen.set(true);
    }
  }

  confirmPlanChange() {
    const t = this.selectedTenant();
    if (!t) return;

    this.actionLoading.set(true);
    const plan = this.newPlanCode();
    this.superAdminService.updatePlan(t.id, plan).subscribe({
      next: (res) => {
        this.toast.success(res.message || `Plano da clínica alterado para ${plan} com sucesso!`);
        this.planModalOpen.set(false);
        this.actionLoading.set(false);
        this.loadAll();
        if (this.activeTab() === 'whatsapp') this.loadWhatsAppGateway();
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao alterar plano da clínica');
        this.actionLoading.set(false);
      },
    });
  }

  async impersonate(t: TenantListItem) {
    const confirmed = await this.dialog.confirm(
      `Entrar no modo suporte como a clínica "${t.name}"? Você visualizará o sistema como o gestor da clínica.`,
      'Modo Suporte (Impersonate)',
      { confirmText: 'Entrar no Suporte', dangerMode: false }
    );
    if (!confirmed) return;

    this.superAdminService.impersonate(t.id).subscribe({
      next: (res) => {
        this.toast.success(`Modo suporte ativado na clínica ${t.name}`);
        this.auth.startImpersonation(res.token, res.user, res.tenant);
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao iniciar modo suporte');
      },
    });
  }

  // --- MÉTODOS DA ABA 2 (WHATSAPP MULTI-TENANT) ---

  loadWhatsAppGateway() {
    this.whatsappLoading.set(true);

    // 1. Status do Servidor
    this.superAdminService.getWhatsAppGatewayStatus().subscribe({
      next: (res) => this.gatewayStatus.set(res),
      error: () => this.toast.error('Falha ao checar status da Evolution API'),
    });

    // 1b. Status da Instância Oficial Master (edupsych_master)
    this.superAdminService.getMasterWhatsAppStatus().subscribe({
      next: (res) => this.masterWhatsAppStatus.set(res),
      error: () => {},
    });

    // 2. Instâncias das Clínicas
    this.superAdminService.getWhatsAppInstances().subscribe({
      next: (res) => {
        this.whatsappInstances.set(res.instances);
        this.whatsappLoading.set(false);
      },
      error: () => {
        this.toast.error('Erro ao carregar instâncias de WhatsApp');
        this.whatsappLoading.set(false);
      },
    });
  }

  eligibleClinicsCount(): number {
    return this.whatsappInstances().filter(i => i.eligible).length;
  }

  evolutionManagerUrl(): string {
    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const backendUrl = this.gatewayStatus()?.health?.managerUrl;
    if (backendUrl && (isLocalHost || !/localhost|127\.0\.0\.1/i.test(backendUrl))) {
      return backendUrl;
    }
    return isLocalHost ? 'http://localhost:8080/manager' : 'https://evo.edupsychpro.tech/manager';
  }

  filteredWhatsappInstances(): ClinicWhatsAppInstance[] {
    let list = this.whatsappInstances();

    // Busca
    if (this.whatsappSearch.trim()) {
      const q = this.whatsappSearch.trim().toLowerCase();
      list = list.filter(i =>
        i.tenantName.toLowerCase().includes(q) ||
        i.tenantSlug.toLowerCase().includes(q) ||
        i.instanceName.toLowerCase().includes(q) ||
        (i.ownerPhone && i.ownerPhone.includes(q))
      );
    }

    // Filtro de Plano
    if (this.whatsappPlanFilter === 'ELEGIVEIS') {
      list = list.filter(i => i.eligible);
    } else if (this.whatsappPlanFilter !== 'TODOS') {
      list = list.filter(i => i.plan === this.whatsappPlanFilter);
    }

    // Filtro de Conexão
    if (this.whatsappStateFilter !== 'TODOS') {
      list = list.filter(i => i.state === this.whatsappStateFilter);
    }

    return list;
  }

  getWhatsappStateBadge(state: string): string {
    switch (state) {
      case 'open':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'connecting':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'close':
        return 'bg-red-500/10 text-red-400 border border-red-500/20';
      case 'not_provisioned':
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    }
  }

  openQrModal(inst: ClinicWhatsAppInstance) {
    this.selectedInstanceForQr.set(inst);
    this.qrModalOpen.set(true);
    this.refreshQrCode();
  }

  openMasterQrModal() {
    const m = this.masterWhatsAppStatus();
    this.selectedInstanceForQr.set({
      tenantId: '__MASTER__',
      tenantName: 'EduPsych Pro (Master Oficial)',
      tenantSlug: 'master',
      plan: 'VIP',
      eligible: true,
      isProvisioned: true,
      instanceName: 'edupsych_master',
      state: m?.state || 'not_provisioned',
      ownerPhone: m?.ownerPhone || null,
      profileName: m?.profileName || null,
    } as ClinicWhatsAppInstance);
    this.qrModalOpen.set(true);
    this.refreshQrCode();
  }

  refreshQrCode() {
    const inst = this.selectedInstanceForQr();
    if (!inst) return;

    this.qrLoading.set(true);
    const req$ = inst.tenantId === '__MASTER__'
      ? this.superAdminService.getMasterWhatsAppQrCode()
      : this.superAdminService.getWhatsAppQrCode(inst.tenantId);

    req$.subscribe({
      next: (res) => {
        this.qrData.set(res);
        this.qrLoading.set(false);
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao carregar QR Code');
        this.qrLoading.set(false);
      },
    });
  }

  async restartMasterWhatsApp() {
    const confirmed = await this.dialog.confirm(
      'Deseja reiniciar a instância oficial da plataforma (edupsych_master)?',
      'Reiniciar WhatsApp Master',
      { confirmText: 'Reiniciar', dangerMode: false }
    );
    if (!confirmed) return;

    this.superAdminService.restartMasterWhatsApp().subscribe({
      next: () => {
        this.toast.success('WhatsApp Oficial Master reiniciado com sucesso!');
        this.loadWhatsAppGateway();
      },
      error: (err) => this.toast.error(err?.error?.error || 'Erro ao reiniciar WhatsApp Master'),
    });
  }

  async disconnectMasterWhatsApp() {
    const confirmed = await this.dialog.confirm(
      'Tem certeza que deseja desconectar o WhatsApp Oficial Master? Códigos 2FA por WhatsApp ficarão indisponíveis até reconectar.',
      'Desconectar WhatsApp Master',
      { confirmText: 'Desconectar', dangerMode: true }
    );
    if (!confirmed) return;

    this.superAdminService.disconnectMasterWhatsApp().subscribe({
      next: () => {
        this.toast.success('WhatsApp Oficial Master desconectado.');
        this.loadWhatsAppGateway();
      },
      error: (err) => this.toast.error(err?.error?.error || 'Erro ao desconectar WhatsApp Master'),
    });
  }

  async restartInstance(inst: ClinicWhatsAppInstance) {
    const confirmed = await this.dialog.confirm(
      `Deseja reiniciar a instância "${inst.instanceName}" da clínica ${inst.tenantName}?`,
      'Reiniciar Instância WhatsApp',
      { confirmText: 'Reiniciar', dangerMode: false }
    );
    if (!confirmed) return;

    this.superAdminService.restartWhatsAppInstance(inst.tenantId).subscribe({
      next: () => {
        this.toast.success(`Instância ${inst.instanceName} reiniciada com sucesso`);
        this.loadWhatsAppGateway();
      },
      error: () => {
        this.toast.error('Erro ao reiniciar instância');
      },
    });
  }

  async disconnectInstance(inst: ClinicWhatsAppInstance) {
    const confirmed = await this.dialog.confirm(
      `Tem certeza que deseja desconectar (logout) o WhatsApp da clínica ${inst.tenantName}? A sessão será encerrada no aparelho.`,
      'Desconectar WhatsApp',
      { confirmText: 'Desconectar', dangerMode: true }
    );
    if (!confirmed) return;

    this.superAdminService.disconnectWhatsAppInstance(inst.tenantId).subscribe({
      next: () => {
        this.toast.success(`Instância ${inst.instanceName} desconectada com sucesso`);
        this.loadWhatsAppGateway();
      },
      error: () => {
        this.toast.error('Erro ao desconectar instância');
      },
    });
  }

  provisionInstance(inst: ClinicWhatsAppInstance) {
    this.superAdminService.provisionWhatsAppInstance(inst.tenantId).subscribe({
      next: (res) => {
        this.toast.success(`Instância provisionada com sucesso: ${res.instanceName || inst.instanceName}`);
        this.loadWhatsAppGateway();
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao provisionar instância');
      },
    });
  }

  // --- MÉTODOS DA ABA 3 (FINANCEIRO & FATURAMENTO SAAS) ---

  loadBilling() {
    this.billingLoading.set(true);
    this.loadBillingConfig();
    this.superAdminService.getBillingStats().subscribe({
      next: (res) => this.billingStats.set(res),
      error: () => this.toast.error('Erro ao carregar métricas de faturamento'),
    });

    this.superAdminService.getInvoices({
      search: this.billingSearch,
      status: this.billingStatusFilter,
    }).subscribe({
      next: (res) => {
        this.invoices.set(res.data);
        this.billingLoading.set(false);
      },
      error: () => {
        this.toast.error('Erro ao listar faturas');
        this.billingLoading.set(false);
      },
    });
  }

  filteredInvoices(): SubscriptionInvoiceItem[] {
    let list = this.invoices();
    if (this.billingSearch.trim()) {
      const q = this.billingSearch.toLowerCase().trim();
      list = list.filter(inv =>
        inv.tenantName.toLowerCase().includes(q) ||
        (inv.owner?.name || '').toLowerCase().includes(q) ||
        (inv.owner?.email || '').toLowerCase().includes(q) ||
        inv.id.toLowerCase().includes(q)
      );
    }
    if (this.billingStatusFilter !== 'TODAS') {
      list = list.filter(inv => inv.status === this.billingStatusFilter);
    }
    return list;
  }

  getInvoiceStatusBadgeClass(status: string): string {
    switch (status) {
      case 'PAGA':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'PENDENTE':
        return 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
      case 'VENCIDA':
        return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
      case 'CANCELADA':
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    }
  }

  openConfirmPaymentModal(inv: SubscriptionInvoiceItem) {
    this.selectedInvoiceForPay.set(inv);
    this.paymentMethodInput.set('PIX');
    this.paymentNotesInput.set('');
    this.confirmPaymentModalOpen.set(true);
  }

  executeConfirmPayment() {
    const inv = this.selectedInvoiceForPay();
    if (!inv) return;

    this.confirmPayLoading.set(true);
    this.superAdminService.confirmInvoicePayment(inv.id, {
      paymentMethod: this.paymentMethodInput(),
      notes: this.paymentNotesInput(),
    }).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Pagamento confirmado com sucesso!');
        this.confirmPayLoading.set(false);
        this.confirmPaymentModalOpen.set(false);
        this.loadBilling();
        this.loadAll();
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao confirmar pagamento');
        this.confirmPayLoading.set(false);
      },
    });
  }

  openNewInvoiceModal() {
    if (this.tenants().length === 0) {
      this.loadTenants();
    }
    const firstTenant = this.tenants()[0]?.id || '';
    this.newInvoiceTenantId.set(firstTenant);
    this.newInvoicePlan.set('PRO');
    this.newInvoiceAmount.set(147);
    const in5Days = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    this.newInvoiceDueDate.set(in5Days);
    this.newInvoiceNotes.set('');
    this.newInvoicePaymentMethod.set('PIX');
    this.newInvoiceModalOpen.set(true);
  }

  onNewInvoicePlanChange() {
    const p = this.newInvoicePlan();
    if (p === 'MENSAL') this.newInvoiceAmount.set(127);
    else if (p === 'SEMESTRAL') this.newInvoiceAmount.set(594);
    else if (p === 'ANUAL') this.newInvoiceAmount.set(828);
    else if (p === 'PRO') this.newInvoiceAmount.set(147);
    else if (p === 'BASICO') this.newInvoiceAmount.set(79);
    else if (p === 'VIP') this.newInvoiceAmount.set(297);
  }

  executeCreateManualInvoice() {
    if (!this.newInvoiceTenantId()) {
      this.toast.error('Selecione a clínica para emitir a fatura');
      return;
    }

    this.createInvoiceLoading.set(true);
    const cents = Math.round(Number(this.newInvoiceAmount()) * 100);

    this.superAdminService.createManualInvoice({
      tenantId: this.newInvoiceTenantId(),
      planCode: this.newInvoicePlan(),
      amountCents: cents,
      dueDate: this.newInvoiceDueDate(),
      notes: this.newInvoiceNotes(),
      paymentMethod: this.newInvoicePaymentMethod(),
    }).subscribe({
      next: () => {
        this.toast.success('Fatura gerada com sucesso!');
        this.createInvoiceLoading.set(false);
        this.newInvoiceModalOpen.set(false);
        this.loadBilling();
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao gerar fatura');
        this.createInvoiceLoading.set(false);
      },
    });
  }

  sendWhatsAppReminder(inv: SubscriptionInvoiceItem) {
    this.reminderLoadingId.set(inv.id);
    this.superAdminService.sendInvoiceReminder(inv.id).subscribe({
      next: (res) => {
        this.reminderLoadingId.set(null);
        if (res.sentViaEvolution) {
          this.toast.success(res.message);
        } else {
          this.toast.info(res.message);
        }
        this.loadBilling();
      },
      error: (err) => {
        this.reminderLoadingId.set(null);
        this.toast.error(err?.error?.error || 'Erro ao disparar lembrete via WhatsApp');
      },
    });
  }

  copyPixCode(code: string | null) {
    if (!code) {
      this.toast.error('Esta fatura não possui código PIX Copia e Cola registrado');
      return;
    }
    navigator.clipboard.writeText(code);
    this.toast.success('Código PIX Copia e Cola copiado para a área de transferência!');
  }

  copyPaymentUrl(url: string | null | undefined) {
    if (!url) {
      this.toast.error('Esta fatura não possui link de pagamento registrado');
      return;
    }
    navigator.clipboard?.writeText(url);
    this.toast.success('Link de pagamento InfinitePay copiado!');
  }

  async deleteInvoice(inv: SubscriptionInvoiceItem) {
    const confirmed = await this.dialog.confirm(
      `Deseja realmente excluir a fatura de ${inv.amountFormatted} da clínica "${inv.tenantName}" (${inv.status})? Esta ação não pode ser desfeita.`,
      'Excluir Fatura',
      { confirmText: 'Excluir', dangerMode: true }
    );
    if (!confirmed) return;

    this.superAdminService.deleteInvoice(inv.id).subscribe({
      next: () => {
        this.toast.success('Fatura excluída com sucesso!');
        this.loadBilling();
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao excluir fatura');
      },
    });
  }

  loadBillingConfig() {
    this.superAdminService.getBillingConfig().subscribe({
      next: (res) => {
        if (res.config) {
          this.billingConfig.set(res.config);
        }
      },
      error: () => console.warn('[LOAD_BILLING_CONFIG_WARN] Falha ao obter dados de recebimento'),
    });
  }

  openConfigModal() {
    const cfg = this.billingConfig();
    if (cfg) {
      this.configPixKeyType.set(cfg.pixKeyType || 'CNPJ');
      this.configPixKey.set(cfg.pixKey || '');
      this.configBeneficiaryName.set(cfg.beneficiaryName || '');
      this.configBeneficiaryDoc.set(cfg.beneficiaryDoc || '');
      this.configBankName.set(cfg.bankName || '');
      this.configBankAgency.set(cfg.bankAgency || '');
      this.configBankAccount.set(cfg.bankAccount || '');
      this.configBankAccountType.set(cfg.bankAccountType || 'CORRENTE');
      this.configGatewayProvider.set(cfg.gatewayProvider || 'none');
      this.configGatewayApiKey.set(cfg.gatewayApiKey || '');
      this.configGatewayWebhookSecret.set(cfg.gatewayWebhookSecret || '');
      this.configInfiniteTag.set(cfg.infiniteTag || '');
    }
    this.configModalOpen.set(true);
  }

  saveBillingConfig() {
    if (!this.configPixKey().trim()) {
      this.toast.error('Informe a Chave PIX para recebimento');
      return;
    }
    if (!this.configBeneficiaryName().trim()) {
      this.toast.error('Informe o nome do Favorecido / Razão Social');
      return;
    }

    if (this.configGatewayProvider() === 'infinitepay' && !this.configInfiniteTag().trim()) {
      this.toast.error('Informe sua InfiniteTag (handle sem $) para usar a InfinitePay');
      return;
    }

    this.savingConfigLoading.set(true);
    this.superAdminService.updateBillingConfig({
      pixKeyType: this.configPixKeyType(),
      pixKey: this.configPixKey().trim(),
      beneficiaryName: this.configBeneficiaryName().trim(),
      beneficiaryDoc: this.configBeneficiaryDoc().trim(),
      bankName: this.configBankName().trim(),
      bankAgency: this.configBankAgency().trim(),
      bankAccount: this.configBankAccount().trim(),
      bankAccountType: this.configBankAccountType(),
      gatewayProvider: this.configGatewayProvider(),
      gatewayApiKey: this.configGatewayApiKey().trim(),
      gatewayWebhookSecret: this.configGatewayWebhookSecret().trim(),
      infiniteTag: this.configInfiniteTag().trim(),
    }).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Configurações de recebimento salvas com sucesso!');
        this.billingConfig.set(res.config);
        this.savingConfigLoading.set(false);
        this.configModalOpen.set(false);
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao salvar configurações');
        this.savingConfigLoading.set(false);
      },
    });
  }

  // =========================================================================
  // MÉTODOS DA ABA 4: BACKUPS, SEGURANÇA & ROLLBACK MULTI-TENANT
  // =========================================================================

  private triggerFileDownload(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }

  filteredBackupTenants(): TenantListItem[] {
    const q = this.backupClinicSearch.toLowerCase().trim();
    if (!q) return this.tenants();
    return this.tenants().filter((t) =>
      t.name.toLowerCase().includes(q) ||
      t.slug.toLowerCase().includes(q) ||
      (t.owner?.email || '').toLowerCase().includes(q)
    );
  }

  loadBackups() {
    this.backupLoading.set(true);
    this.superAdminService.listSavedBackups().subscribe({
      next: (res) => {
        this.savedBackups.set(res.files || []);
        this.backupLoading.set(false);
      },
      error: () => {
        this.backupLoading.set(false);
      },
    });
  }

  exportClinic(t: TenantListItem) {
    this.toast.info(`Gerando snapshot seguro da clínica "${t.name}"...`);
    this.superAdminService.exportClinicBackup(t.id).subscribe({
      next: (blob) => {
        const safeSlug = t.slug.replace(/[^a-zA-Z0-9_-]/g, '_');
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const filename = `backup_${safeSlug}_${timestamp}.json`;
        this.triggerFileDownload(blob, filename);
        this.toast.success(`Backup da clínica "${t.name}" gerado com sucesso!`);
        this.loadBackups();
      },
      error: (err) => {
        this.toast.error('Erro ao exportar backup da clínica');
        console.error(err);
      },
    });
  }

  downloadDbDump() {
    this.dbDumpLoading.set(true);
    this.toast.info('Gerando dump global do banco de dados...');
    this.superAdminService.downloadDatabaseDump().subscribe({
      next: (blob) => {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const filename = `edupsych_dump_${timestamp}.sql`;
        this.triggerFileDownload(blob, filename);
        this.toast.success('Dump global do banco de dados baixado com sucesso!');
        this.dbDumpLoading.set(false);
      },
      error: (err) => {
        this.toast.error('Erro ao gerar dump do banco');
        this.dbDumpLoading.set(false);
        console.error(err);
      },
    });
  }

  downloadBackupFile(file: SavedBackupFile) {
    this.superAdminService.downloadBackupFile(file.filename).subscribe({
      next: (blob) => {
        this.triggerFileDownload(blob, file.filename);
        this.toast.success(`Download de ${file.filename} concluído!`);
      },
      error: () => this.toast.error('Erro ao baixar arquivo do servidor'),
    });
  }

  openRestoreModal(t: TenantListItem) {
    this.selectedTenantForRestore.set(t);
    this.restoreFileJson.set(null);
    this.restoreFileName.set('');
    this.restoreModalOpen.set(true);
  }

  onFileSelected(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;

    this.restoreFileName.set(file.name);
    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const json = JSON.parse(e.target.result);
        if (!json || !json.data) {
          this.toast.error('Arquivo de backup inválido: formato não reconhecido.');
          this.restoreFileJson.set(null);
          return;
        }
        this.restoreFileJson.set(json);
        this.toast.success(`Arquivo "${file.name}" carregado e validado com sucesso!`);
      } catch (err) {
        this.toast.error('Erro ao processar JSON: arquivo inválido ou corrompido.');
        this.restoreFileJson.set(null);
      }
    };
    reader.readAsText(file);
  }

  async executeRestore() {
    const t = this.selectedTenantForRestore();
    const data = this.restoreFileJson();
    if (!t || !data) return;

    const confirmed = await this.dialog.confirm(
      `ATENÇÃO: Você está prestes a aplicar um rollback completo na clínica "${t.name}". Todos os dados atuais da clínica serão substituídos pelos registros do snapshot. Um snapshot de segurança preventivo será criado automaticamente no servidor antes de aplicar. Deseja prosseguir com a restauração?`,
      'Confirmar Rollback da Clínica'
    );

    if (!confirmed) return;

    this.restoreLoading.set(true);
    this.superAdminService.restoreClinicBackup(t.id, data).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Rollback concluído com sucesso!');
        this.restoreModalOpen.set(false);
        this.restoreLoading.set(false);
        this.loadAll();
        this.loadBackups();
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Erro ao executar rollback');
        this.restoreLoading.set(false);
      },
    });
  }
}
