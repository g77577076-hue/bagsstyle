document.querySelectorAll('[data-filter]').forEach(function(btn){
  btn.addEventListener('click',function(){
    var cat=btn.getAttribute('data-filter');
    document.querySelectorAll('[data-filter]').forEach(function(b){b.setAttribute('aria-pressed',b===btn?'true':'false')});
    document.querySelectorAll('#products .card').forEach(function(c){
      c.hidden = !(cat==='all'||c.getAttribute('data-cat')===cat);
    });
  });
});
var gm=document.querySelector('.gmain img');
document.querySelectorAll('.thumbs button').forEach(function(b){
  b.addEventListener('click',function(){
    if(!gm) return;
    gm.src=b.getAttribute('data-src');
    document.querySelectorAll('.thumbs button').forEach(function(x){x.setAttribute('aria-current',x===b?'true':'false')});
  });
});
