'use strict';
const form=document.querySelector('#pricing-form');
const price=document.querySelector('#price');
const result=document.querySelector('#price-result');
const reset=document.querySelector('#reset-price');
form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!form.reportValidity())return;
  const value=Number(price.value);
  if(!Number.isSafeInteger(value)||value<1||value>1000000)return;
  const fmt=new Intl.NumberFormat('en-KE');
  result.textContent='Price approved in simulation.\n2 × KES '+fmt.format(value)+' = KES '+fmt.format(value*2)+'.\nWould create invoice and queue a dry-run payment request. No external action taken.';
});
reset.addEventListener('click',()=>{
  form.reset();
  result.textContent='Held for owner pricing. Invoice and collection are paused.';
  price.focus();
});
