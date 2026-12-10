const {app,BrowserWindow}=require('electron');
app.whenReady().then(()=>{
  const w=new BrowserWindow({width:1280,height:800,title:'Lavagna Tattica',backgroundColor:'#15171a',
    webPreferences:{backgroundThrottling:false}});
  w.loadFile('index.html');
});
app.on('window-all-closed',()=>app.quit());
