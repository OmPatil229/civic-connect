async page=>{
 const log=[],errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.setDefaultTimeout(2400)
 const tap=async name=>page.getByRole('button',{name,exact:true}).first().click()
 await page.reload()
 try{
 await page.setViewportSize({width:390,height:844})
 await page.waitForTimeout(500)
 await page.screenshot({path:'output/playwright/surat.png'})
 await tap('View all');await tap('Map view');log.push('sheet')
 await tap('Streetlight out');await tap('Still there')
 await page.getByText('Resident says the issue remains. Review requested.').waitFor();log.push('dispute')
 await tap('Back');await tap('Explore')
 await page.waitForTimeout(530)
 const box=await page.locator('.pin').first().boundingBox()
 await page.mouse.move(175,172);await page.mouse.down();await page.mouse.move(250,190,{steps:6});await page.mouse.up()
 await page.waitForTimeout(300)
 const end=await page.locator('.pin').first().boundingBox()
 log.push(['pan delta',end.x-box.x,end.y-box.y])
 await page.setViewportSize({width:1440,height:900})
 await tap('Recenter on demo location');await page.waitForTimeout(380)
 await tap('Zoom in');await tap('Zoom out');log.push('zoom')
 await tap('Pothole on Hazira Road');log.push(await page.getByRole('link',{name:'Google Maps'}).getAttribute('href'))
 await tap('Present');await page.getByText('Your response is saved. You can change it here.').waitFor()
 await tap('Follow');log.push('observations + saved')
 }catch(e){errors.push(String(e))}
 return {log,errors}
}
