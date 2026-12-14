/* Run a test harness on any discovered Bangle.js devices */
Bangle.loadWidgets();
Bangle.drawWidgets();
var devices = {};
//NRF.setAdvertising({},{name:"Off!"});
function flashDevice(device) {
  print("Connect...");
  let uart, line = "";
  return require("ble_uart").connect(device).
  then( u => {
    uart = u;
    print('Reset..');
    uart.on('data', function(d) { 
      line += d;
      let l = line.split("\n");
      while (l.length>1)
        print("] "+JSON.stringify(l.shift().trim()).slice(1,-1));
      line = l[0]||"";
    });
    return uart.write(`\x10reset()\n`);    
  }).then(() => {
    return new Promise(r => {
      print('Wait...');
      setTimeout(r, 1000);
    });
  }).then( function() {
    print('Upload code');
    let tz = require('Storage').readJSON('setting.json',1).timezone;
    return uart.write(`\x10Terminal.setConsole(1);setTime(${getTime()});E.setTimeZone(${tz});(s=>s&&(s.timezone=${tz},require('Storage').write('setting.json',s)))(require('Storage').readJSON('setting.json',1));NRF.sleep();if (process.env.VERSION.replace(".",0).replace("v",".")<2.28) E.showMessage("OLD\\nFIRMWARE"); else if(require("Storage").list().length<10 || ((require("Storage").readJSON("boot.info",1)||{}).version < 0.65)){E.showMessage("Factory\\nReset...");Bangle.factoryReset(true);E.reboot();} else { require('Storage').writeJSON('welcome.json',{welcomed: false});E.showMessage("Loading Test...");Bangle.setPollInterval(800);Bangle.off=Bangle.softOff;Bangle.showTestScreen();}\n`);
  }).then(() => {
    return new Promise(r => {
      print('Wait...');
      setTimeout(r, 100);
    });
  }).then( function() {
    try { uart.disconnect(); } catch {};
    print('Done!');
  }).catch(function(e) {
    print('Error',e);
  });
}
function search() {
  print('Searching...');
  NRF.findDevices(function(devs) {
    var chosen, newDevs = [];
    devs.forEach(dev => {
      if (!(dev.id in devices)) {
        dev.firstSeen = Date.now();
        devices[dev.id] = dev;
        newDevs.push(dev.id.split(" ")[0]);
      }
      if (devices[dev.id].firstSeen+1000 < Date.now())
        chosen = dev;
    });
    var msg = "";
    if (newDevs.length)
      msg += "New\n"+newDevs.join("\n")+"\n";
    if (chosen) {
      msg += "Connect\n"+chosen.id.split(" ")[0];
      flashDevice(chosen);
      delete devices[chosen.id];
    }
    if (msg=="") msg="No new\ndevices";
    E.showMessage(msg);
  }, {timeout : 1000, filters : [{ namePrefix: 'Bangle.js' }]});
}
setInterval(function() {
  try {
    search();
  } catch(e) {
    print("err:",e);
  }
}, 12000);
search();
if (!NRF.getSecurityStatus().connected) Terminal.setConsole();

