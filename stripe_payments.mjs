// Sandbox only. Live checkout requires a separate legal, tax and refund release.
export const PACKS=Object.freeze({starter:1,founder:3,entrepreneur:5});
export const PURPOSE='drop_lab_sandbox_v71';
export const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export const validPrice=(p,c,a)=>Object.hasOwn(PACKS,p)&&['pln','usd'].includes(c)&&Number.isSafeInteger(a)&&a>=100&&a<=1000000;
export const stripeSandbox=env=>/^sk_test_[A-Za-z0-9_]+$/.test(env.STRIPE_SECRET_KEY||'')&&/^whsec_[A-Za-z0-9_]+$/.test(env.STRIPE_WEBHOOK_SECRET||'');
export function checkoutParams({user,pack,currency,amount,requestId,base}){
 if(!uuid(user.id)||!uuid(requestId)||!validPrice(pack,currency,amount))throw Error('INVALID_CHECKOUT');
 const url=new URL(base);if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('INVALID_APP_URL');
 const origin=url.origin;
 return new URLSearchParams({mode:'payment','line_items[0][price_data][currency]':currency,'line_items[0][price_data][unit_amount]':String(amount),'line_items[0][price_data][product_data][name]':`DROP LAB — ${pack.toUpperCase()} (${PACKS[pack]} credits)`,'line_items[0][quantity]':'1',client_reference_id:user.id,'metadata[purpose]':PURPOSE,'metadata[pack]':pack,'metadata[credits]':String(PACKS[pack]),'metadata[currency]':currency,'metadata[list_amount]':String(amount),'metadata[request_id]':requestId,success_url:`${origin}/?view=profile&payment=success`,cancel_url:`${origin}/?view=profile&payment=cancel`,'payment_method_types[0]':'card',allow_promotion_codes:'true','adaptive_pricing[enabled]':'false','automatic_tax[enabled]':'false',customer_email:user.email});
}
// Signed events are only a notification; fetch the canonical session from Stripe.
export function paidSession(s,adminId){
 if(s?.metadata?.purpose!==PURPOSE)return null;
 const m=s.metadata,amount=Number(m.list_amount),credits=PACKS[m.pack];
 if(s.livemode!==false||s.mode!=='payment'||!/^cs_test_[A-Za-z0-9_]+$/.test(s.id||'')||!uuid(s.client_reference_id)||s.client_reference_id.toLowerCase()!==adminId||!uuid(m.request_id)||!validPrice(m.pack,m.currency,amount)||m.credits!==String(credits)||s.currency!==m.currency)throw Error('STRIPE_SESSION_MISMATCH');
 if(s.status!=='complete'||!['paid','no_payment_required'].includes(s.payment_status))return null;
 const paid=s.amount_total,discount=s.total_details?.amount_discount;
 if(!Number.isSafeInteger(paid)||paid<0||paid>amount||s.amount_subtotal!==amount||discount!==amount-paid||s.total_details?.amount_tax!==0||s.total_details?.amount_shipping!==0||(paid===0?s.payment_status!=='no_payment_required':s.payment_status!=='paid')||(paid>0&&!/^pi_[A-Za-z0-9_]+$/.test(s.payment_intent||'')))throw Error('STRIPE_AMOUNT_MISMATCH');
 return {p_user:s.client_reference_id,p_session:s.id,p_intent:paid>0?s.payment_intent:null,p_request:m.request_id,p_pack:m.pack,p_credits:credits,p_currency:s.currency,p_list_amount:amount,p_paid_amount:paid};
}
