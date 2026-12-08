import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Share2, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import CopyIdBadge from '../components/CopyIdBadge';

const ROADMAP = [
  { key: 'pending', label: 'Lead Submitted', detail: 'Lead saved with unique SPL Lead ID.' },
  { key: 'in_progress', label: 'Under Review / Verification', detail: 'Tracking & partner check in progress.' },
  { key: 'approved', label: 'Approved & Reward Credited', detail: 'Verified lead — reward eligible/credited.' },
];

export default function LeadDetailsPage() {
  const { leadCode } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadLead() {
      setLoading(true);
      const { data } = await supabase
        .from('lead_submissions')
        .select('*, campaigns(title, provider, reward_amount, external_link, task_code)')
        .eq('lead_code', leadCode)
        .single();
      if (active) {
        setLead(data || null);
        setLoading(false);
      }
    }
    loadLead();
    return () => {
      active = false;
    };
  }, [leadCode]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060E14] text-slate-400 flex items-center justify-center text-sm">
        Loading lead details...
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="min-h-screen bg-[#060E14] text-white p-6 flex flex-col items-center justify-center gap-3">
        <p className="text-sm text-slate-400">Lead not found.</p>
        <button
          onClick={() => navigate('/app/leads')}
          className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm"
        >
          Back to My Leads
        </button>
      </div>
    );
  }

  const baseUrl = lead.campaigns?.external_link || '';
  const trackingUrl = baseUrl
    ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}lead_id=${encodeURIComponent(lead.lead_code)}`
    : '';

  const rewardVal = lead.reward_amount ?? lead.campaigns?.reward_amount ?? 0;
  const isRejected = ['rejected', 'cancelled'].includes((lead.status || '').toLowerCase());

  const getStepState = (stepKey) => {
    const status = (lead.status || 'pending').toLowerCase();
    if (status === 'approved' || status === 'successful' || status === 'completed') {
      return 'done';
    }
    if (status === 'in_progress' || status === 'verified') {
      if (stepKey === 'pending' || stepKey === 'in_progress') return 'done';
      return 'upcoming';
    }
    // default 'pending'
    if (stepKey === 'pending') return 'done';
    if (stepKey === 'in_progress') return 'active';
    return 'upcoming';
  };

  const handleShareLink = async () => {
    if (!trackingUrl) return;
    const text = `Complete your application for ${lead.campaigns?.title || 'offer'} (Ref: ${lead.lead_code}): ${trackingUrl}`;
    if (navigator.share) {
      await navigator.share({
        title: lead.campaigns?.title || 'SPL LeadX Link',
        text,
        url: trackingUrl,
      });
    } else {
      await navigator.clipboard.writeText(text);
      alert('Share link copied!');
    }
  };

  return (
    <div className="min-h-screen bg-[#060E14] text-white pb-28">
      <div className="sticky top-0 z-20 bg-[#060E14]/95 backdrop-blur border-b border-white/10 px-4 py-3.5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/app/leads')}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-semibold text-base">Lead Details</h1>
          <p className="text-xs text-slate-400 truncate">
            {lead.campaigns?.title || 'Campaign Lead'}
          </p>
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-xl mx-auto">
        {/* Lead ID + Copy Button */}
        <CopyIdBadge label="Lead ID" value={lead.lead_code} />

        {/* Details Card */}
        <div className="rounded-2xl p-4 bg-[#0B1721] border border-white/10 divide-y divide-white/5 text-sm">
          <div className="py-2.5 flex justify-between gap-3">
            <span className="text-slate-400">Submitted Date</span>
            <span className="font-medium text-right">
              {new Date(lead.created_at).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>

          <div className="py-2.5 flex justify-between items-center gap-3">
            <span className="text-slate-400">Status</span>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 capitalize">
              {(lead.status || 'pending').replace('_', ' ')}
            </span>
          </div>

          <div className="py-2.5 flex justify-between gap-3">
            <span className="text-slate-400">Campaign Reward</span>
            <span className="font-bold text-emerald-400">₹{rewardVal}</span>
          </div>

          <div className="py-2.5 flex justify-between gap-3">
            <span className="text-slate-400">Lead Name</span>
            <span className="font-medium text-right">{lead.customer_name}</span>
          </div>

          <div className="py-2.5 flex justify-between gap-3">
            <span className="text-slate-400">Mobile Number</span>
            <span className="font-medium text-right">{lead.customer_mobile}</span>
          </div>

          <div className="py-2.5 flex justify-between gap-3">
            <span className="text-slate-400">Email</span>
            <span className="font-medium text-right break-all">{lead.customer_email}</span>
          </div>

          {lead.pan_number && (
            <div className="py-2.5 flex justify-between gap-3">
              <span className="text-slate-400">PAN</span>
              <span className="font-mono font-medium text-right">{lead.pan_number}</span>
            </div>
          )}
        </div>

        {/* Roadmap Section */}
        <div className="rounded-2xl p-4 bg-[#0B1721] border border-white/10">
          <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-4">
            Lead Roadmap
          </h2>

          {isRejected ? (
            <div className="flex items-start gap-3 rounded-xl bg-red-500/10 border border-red-500/25 p-3">
              <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-300 capitalize">
                  Lead {lead.status}
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  {lead.admin_note || 'Lead did not qualify as per partner guidelines.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {ROADMAP.map((item, idx) => {
                const state = getStepState(item.key);
                const isLast = idx === ROADMAP.length - 1;
                return (
                  <div key={item.key} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      {state === 'done' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                      ) : (
                        <Clock
                          className={`w-5 h-5 shrink-0 ${
                            state === 'active' ? 'text-amber-400' : 'text-slate-600'
                          }`}
                        />
                      )}
                      {!isLast && (
                        <div
                          className={`w-0.5 h-7 mt-1 ${
                            state === 'done' ? 'bg-emerald-500/50' : 'bg-white/10'
                          }`}
                        />
                      )}
                    </div>
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          state === 'upcoming' ? 'text-slate-500' : 'text-white'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-400">{item.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action: Open Link (Self) or Share Link (Customer) */}
      {trackingUrl && (
        <div className="fixed bottom-0 inset-x-0 z-20 bg-[#060E14]/95 backdrop-blur border-t border-white/10 p-4">
          <div className="max-w-xl mx-auto">
            {lead.lead_type === 'self' ? (
              <a
                href={trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-bold text-sm"
              >
                <ExternalLink className="w-4 h-4" />
                Open Link
              </a>
            ) : (
              <button
                type="button"
                onClick={handleShareLink}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-bold text-sm"
              >
                <Share2 className="w-4 h-4" />
                Share Link
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
