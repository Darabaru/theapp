-- Keep the view's public API while making the view itself run as the caller.
-- The guarded function returns only report fields for the current donor.
create function public.get_donor_redemption_report_rows()
returns table (
  voucher_id uuid,
  campaign_id uuid,
  campaign_title varchar(200),
  ad_set_name varchar(150),
  masked_citizen_name text,
  distribution_point_name varchar(150),
  kecamatan varchar(100),
  kelurahan varchar(100),
  rw varchar(10),
  voucher_status varchar(30),
  claimed_at timestamptz,
  redeemed_at timestamptz,
  expires_at timestamptz,
  proof_photo_url text,
  distance_to_point_meters double precision,
  verified_by_duty_code varchar(50),
  rating_emoticon varchar(20),
  satisfaction_score integer,
  citizen_aspirasi_text varchar(150)
)
language sql stable security definer set search_path = '' as $$
  select v.id,v.campaign_id,c.title,ads.ad_set_name,
         'Warga Penerima'::text,pt.point_name,pt.kecamatan,pt.kelurahan,pt.rw,
         v.status,v.claimed_at,v.redeemed_at,v.expires_at,
         ev.proof_photo_url,ev.distance_to_point_meters,ka.duty_code,
         cs.rating_emoticon,cs.numeric_score,null::varchar(150)
  from public.citizen_vouchers v
  join public.donor_campaigns c on c.id=v.campaign_id
  join public.donor_ad_sets ads on ads.id=v.ad_set_id
  join public.ref_distribution_points pt on pt.id=v.point_id
  left join public.citizen_redemption_evidences ev on ev.voucher_id=v.id
  left join public.donor_kader_assignments ka on ka.id=ev.kader_assignment_id
  left join public.citizen_satisfaction_surveys cs on cs.voucher_id=v.id
  where auth.uid() is not null
    and exists (select 1 from public.donors_profiles dp
                where dp.id=c.donor_id and dp.citizen_user_id=auth.uid());
$$;
revoke all on function public.get_donor_redemption_report_rows() from public,anon;
grant execute on function public.get_donor_redemption_report_rows() to authenticated;

create or replace view public.v_donor_redemption_reports
with (security_invoker=true,security_barrier=true) as
select voucher_id,campaign_id,campaign_title::varchar(200) as campaign_title,
       ad_set_name::varchar(150) as ad_set_name,masked_citizen_name,
       distribution_point_name::varchar(150) as distribution_point_name,
       kecamatan::varchar(100) as kecamatan,kelurahan::varchar(100) as kelurahan,
       rw::varchar(10) as rw,voucher_status::varchar(30) as voucher_status,
       claimed_at,redeemed_at,expires_at,proof_photo_url,distance_to_point_meters,
       verified_by_duty_code::varchar(50) as verified_by_duty_code,
       rating_emoticon::varchar(20) as rating_emoticon,satisfaction_score,
       citizen_aspirasi_text::varchar(150) as citizen_aspirasi_text
from public.get_donor_redemption_report_rows();
revoke all on public.v_donor_redemption_reports from public,anon;
grant select on public.v_donor_redemption_reports to authenticated;
