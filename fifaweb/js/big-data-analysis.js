const MAPS = {
  jan8_college_football: "https://felt.com/embed/map/Event-1-NRG-Jan-8-2024-College-Football-copy-M2aOwIdcQaat71xrbsuTbB?loc=29.685,-95.411,12.56z",
  jan11_playoff: "https://felt.com/embed/map/Event-2-NRG-Jan-11-Playoff-copy-CSHN59AG9BT5KO1HZRoTWAbB?loc=29.69314,-95.41,12.56z",
  jun28_beyonce: "https://felt.com/embed/map/Event-3-NRG-Jun-28-Beyonce-Concert-copy-9CS5Yjof2TcyzNbEgkbTF9BA?loc=29.685,-95.411,12.56z",
  oct6_football: "https://felt.com/embed/map/Event4-NRG-Oct-6-2024-Football-Game-copy-MG79CIP7sTmS7yntvbbBYeC?loc=29.685,-95.411,12.56z"
};

// Initialize DOM elements
const sel = document.getElementById('eventSel');
const mapFrame = document.getElementById('mapFrame');
const buffer = document.getElementById('bufferRange');
const bufferOut = document.getElementById('bufferOut');

// Post-Event Analysis DOM elements
const postEventSel = document.getElementById('postEventSel');
const postMapFrame = document.getElementById('postMapFrame');
const postOriginSelect = document.getElementById('postOriginSelect');
const postDestinationSelect = document.getElementById('postDestinationSelect');
const postHourSelect = document.getElementById('postHourSelect');
const postRouteResults = document.getElementById('postRouteResults');
const postRouteMapDiv = document.getElementById('postRouteMap');
const postMapContainer = document.getElementById('postMapContainer');

// Event listeners
sel.addEventListener('change', async () => { 
  mapFrame.src = MAPS[sel.value]; 
  
  // Load data for new event and update chord diagram
  currentEvent = sel.value;
  const container = document.getElementById('chordDiagram');
  container.innerHTML = '<div style="padding: 50px; text-align: center;">Loading data...</div>';
  
  try {
    await loadEventData(currentEvent);
    const timeValue = document.getElementById('timeSelector').value;
    drawChordDiagram(timeValue, currentDataType);
    
    // Update arrival and departure charts
    drawProfileChart('arrivalChart', 'arrival', 'var(--good)');
    drawProfileChart('departureChart', 'departure', 'var(--med)');
    
    // Update special event data
    displaySpecialEventData();
  } catch (error) {
    console.error('Error loading event data:', error);
    container.innerHTML = '<div style="padding: 50px; text-align: center; color: red;">Error loading data</div>';
  }
});

buffer.addEventListener('input', () => { 
  bufferOut.textContent = buffer.value + " mi"; 
  update(); 
});

// Post-Event Analysis event listeners
if (postEventSel) {
  postEventSel.addEventListener('change', async () => { 
    if (postMapFrame) postMapFrame.src = MAPS[postEventSel.value]; 
    
    // Load data for post-event analysis
    try {
      await loadPostEventData(postEventSel.value);
      populatePostEventSelectors();
      renderPostEventFilteredResults();
      
      // Update post-event arrival and departure charts
      drawPostEventProfileChart('postArrivalChart', 'arrival', 'var(--good)');
      drawPostEventProfileChart('postDepartureChart', 'departure', 'var(--med)');
    } catch (error) {
      console.error('Error loading post-event data:', error);
      if (postRouteResults) postRouteResults.innerHTML = '<div style="padding: 30px; text-align: center; color: red;">Error loading data</div>';
    }
  });
}

// Post-Event Analysis dropdown event listeners
if (postOriginSelect) postOriginSelect.addEventListener('change', renderPostEventFilteredResults);
if (postDestinationSelect) postDestinationSelect.addEventListener('change', renderPostEventFilteredResults);
if (postHourSelect) postHourSelect.addEventListener('change', renderPostEventFilteredResults);

// OD data from CSV with time periods
const locations = ['Parklot', 'Rideshare', 'Region 3', 'Region 4'];
const timeLabels = [
  '00:00 - 06:00', '06:00 - 07:00', '07:00 - 08:00', '08:00 - 09:00', '09:00 - 10:00',
  '10:00 - 11:00', '11:00 - 12:00', '12:00 - 13:00', '13:00 - 14:00', '14:00 - 15:00',
  '15:00 - 16:00', '16:00 - 17:00', '17:00 - 18:00', '18:00 - 19:00', '19:00 - 20:00',
  '20:00 - 21:00', '21:00 - 22:00', '22:00 - 23:00', '23:00 - 00:00'
];

// Event to CSV file mapping
const EVENT_DATA_FILES = {
  jan8_college_football: {
    trips: 'data/Jan 8 2024 College Football_Trip.csv',
    percent: 'data/Jan 8 2024 College Football_percent.csv',
    profiles: 'data/Jan 8 2024_Arrival_Departure Profile.csv',
    specialEvent: 'data/Jan 8 2024_Special Event.csv'
  },
  jan11_playoff: {
    trips: 'data/Jan 11 Playoff Hourly_Trip.csv',
    percent: 'data/Jan 11 Playoff Hourly_percent.csv',
    profiles: 'data/Jan 11 2024_Arrival_Departure Profile.csv',
    specialEvent: 'data/Jan 11 2024_Special Event.csv'
  },
  jun28_beyonce: {
    trips: 'data/Jun 28 Beyonce_Trip.csv',
    percent: 'data/Jun 28 Beyonce_percent.csv',
    profiles: 'data/June 28 2024_Arrival_Departure Profile.csv',
    specialEvent: 'data/Jun 28 2024_Special Event.csv'
  },
  oct6_football: {
    trips: 'data/Oct 6 2024_Trip.csv',
    percent: 'data/Oct 6 2024_percent.csv',
    profiles: 'data/Oct 6 2024_Arrival_Departure Profile.csv',
    specialEvent: 'data/Oct 6 2024_Special Event.csv'
  }
};

// Store loaded data for each event
let eventDataCache = {};
let currentEvent = 'jan8_college_football';
let currentDataType = 'trips';
let dataLoaded = false;

// Function to parse CSV data into OD structure
function parseCSVtoOD(csvData) {
  const odData = {};
  
  csvData.forEach(row => {
    const origin = row.Origin;
    const destination = row.Destination;
    
    if (!odData[origin]) {
      odData[origin] = {};
    }
    
    // Extract hourly values (skip Origin and Destination columns)
    const hourlyValues = [];
    for (let key in row) {
      if (key !== 'Origin' && key !== 'Destination') {
        const value = parseFloat(row[key]);
        hourlyValues.push(isNaN(value) ? 0 : value);
      }
    }
    
    odData[origin][destination] = hourlyValues;
  });
  
  return odData;
}

// Load data for a specific event
async function loadEventData(eventId) {
  if (eventDataCache[eventId]) {
    return eventDataCache[eventId];
  }
  
  try {
    const files = EVENT_DATA_FILES[eventId];
    
    // Load trip, percent, profile, and special event data
    const [tripsData, percentData, profilesData, specialEventData] = await Promise.all([
      d3.csv(files.trips),
      d3.csv(files.percent),
      d3.csv(files.profiles),
      d3.csv(files.specialEvent)
    ]);
    
    eventDataCache[eventId] = {
      trips: parseCSVtoOD(tripsData),
      percent: parseCSVtoOD(percentData),
      profiles: {
        arrival: profilesData.map(d => parseFloat(d['Arrival Profile']) || 0),
        departure: profilesData.map(d => parseFloat(d['Departure Profile']) || 0),
        timeRanges: profilesData.map(d => d['Time Range'])
      },
      specialEvent: specialEventData[0] // Get first (and only) row
    };
    
    return eventDataCache[eventId];
  } catch (error) {
    console.error(`Error loading data for event ${eventId}:`, error);
    throw error;
  }
}

// Initialize with first event
async function initializeData() {
  try {
    await loadEventData(currentEvent);
    dataLoaded = true;
    update();
  } catch (error) {
    console.error('Error initializing data:', error);
    const container = document.getElementById('chordDiagram');
    if (container) {
      container.innerHTML = '<div style="padding: 50px; text-align: center; color: red;">Error loading data. Please check console.</div>';
    }
  }
}

// Function to build matrix for a specific time period
function buildMatrix(timeIndex, dataType = 'trips') {
  if (!eventDataCache[currentEvent]) {
    return [];
  }
  
  const odData = eventDataCache[currentEvent][dataType];
  const matrix = [];
  
  locations.forEach(origin => {
    const row = [];
    locations.forEach(dest => {
      if (!odData[origin] || !odData[origin][dest]) {
        row.push(0);
      } else if (timeIndex === 'all') {
        // Sum all time periods
        const total = odData[origin][dest].reduce((sum, val) => sum + val, 0);
        row.push(total);
      } else {
        row.push(odData[origin][dest][timeIndex] || 0);
      }
    });
    matrix.push(row);
  });
  
  return matrix;
}

// Draw interactive chord diagram
function drawChordDiagram(timeIndex = 'all', dataType = 'trips') {
  const container = document.getElementById('chordDiagram');
  
  if (!container) {
    console.warn('Chord diagram container not found');
    return;
  }
  
  container.innerHTML = '';
  
  if (!dataLoaded) {
    container.innerHTML = '<div style="padding: 50px; text-align: center;">Loading data...</div>';
    return;
  }
  
  const matrix = buildMatrix(timeIndex, dataType);
  
  const width = 550;
  const height = 550;
  const outerRadius = Math.min(width, height) * 0.30;
  const innerRadius = outerRadius - 25;
  
  const svg = d3.select(container)
    .append('svg')
    .attr('width', '100%')
    .attr('height', '100%')
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('preserveAspectRatio', 'xMidYMid meet')
    .attr('style', 'max-width: 550px; max-height: 550px;')
    .append('g')
    .attr('transform', `translate(${width / 2},${height / 2})`);
  
  const colors = ['#4A90E2', '#E24A4A', '#50C878', '#FFB347'];
  
  const chord = d3.chord()
    .padAngle(0.05)
    .sortSubgroups(d3.descending);
  
  const arc = d3.arc()
    .innerRadius(innerRadius)
    .outerRadius(outerRadius);
  
  const ribbon = d3.ribbon()
    .radius(innerRadius);
  
  const chords = chord(matrix);
  
  // Add groups (arcs)
  const group = svg.append('g')
    .selectAll('g')
    .data(chords.groups)
    .join('g');
  
  group.append('path')
    .attr('fill', d => colors[d.index])
    .attr('stroke', d => colors[d.index])
    .attr('d', arc)
    .style('cursor', 'pointer')
    .on('mouseover', function(event, d) {
      d3.select(this).style('opacity', 0.8);
      svg.selectAll('.ribbon')
        .style('opacity', r => (r.source.index === d.index || r.target.index === d.index) ? 0.8 : 0.1);
    })
    .on('mouseout', function() {
      d3.select(this).style('opacity', 1);
      svg.selectAll('.ribbon').style('opacity', 0.7);
    });
  
  // Add labels
  group.append('text')
    .each(d => { d.angle = (d.startAngle + d.endAngle) / 2; })
    .attr('dy', '.35em')
    .attr('transform', d => `
      rotate(${(d.angle * 180 / Math.PI - 90)})
      translate(${outerRadius + 40})
      ${d.angle > Math.PI ? 'rotate(180)' : ''}
    `)
    .attr('text-anchor', d => d.angle > Math.PI ? 'end' : 'start')
    .style('font-size', '14px')
    .style('font-weight', 'bold')
    .style('fill', '#000')
    .style('pointer-events', 'none')
    .text(d => locations[d.index]);
  
  // Add ribbons (connections)
  svg.append('g')
    .attr('fill-opacity', 0.7)
    .selectAll('path')
    .data(chords)
    .join('path')
    .attr('class', 'ribbon')
    .attr('d', ribbon)
    .attr('fill', d => colors[d.source.index])
    .attr('stroke', d => colors[d.source.index])
    .style('cursor', 'pointer')
    .on('mouseover', function(event, d) {
      d3.select(this).style('opacity', 1);
      // Show tooltip with flow information
      const valueLabel = dataType === 'trips' ? 'Trips' : 'Percentage';
      const valueFormatted = dataType === 'trips' ? d.source.value.toLocaleString() : d.source.value.toFixed(3) + '%';
      
      const tooltip = d3.select('body').append('div')
        .attr('class', 'chord-tooltip')
        .style('position', 'absolute')
        .style('background', 'rgba(0,0,0,0.8)')
        .style('color', 'white')
        .style('padding', '8px')
        .style('border-radius', '4px')
        .style('font-size', '12px')
        .style('pointer-events', 'none')
        .style('z-index', '10000')
        .style('left', (event.pageX + 10) + 'px')
        .style('top', (event.pageY - 10) + 'px')
        .html(`<strong>${locations[d.source.index]} → ${locations[d.target.index]}</strong><br/>${valueLabel}: ${valueFormatted}`);
    })
    .on('mousemove', function(event) {
      d3.select('.chord-tooltip')
        .style('left', (event.pageX + 10) + 'px')
        .style('top', (event.pageY - 10) + 'px');
    })
    .on('mouseout', function() {
      d3.select(this).style('opacity', 0.7);
      d3.selectAll('.chord-tooltip').remove();
    });
}

// Time period controls
const timeSelector = document.getElementById('timeSelector');
const timeSlider = document.getElementById('timeSlider');
const playButton = document.getElementById('playButton');
const dataTypeRadios = document.querySelectorAll('input[name="dataType"]');
let playInterval = null;
let isPlaying = false;

// Event listeners for data type toggle
dataTypeRadios.forEach(radio => {
  radio.addEventListener('change', (e) => {
    currentDataType = e.target.value;
    const timeValue = timeSelector.value;
    drawChordDiagram(timeValue, currentDataType);
  });
});

// Event listeners for time controls
timeSelector.addEventListener('change', () => {
  const value = timeSelector.value;
  if (value !== 'all') {
    timeSlider.value = value;
  }
  drawChordDiagram(value, currentDataType);
  stopPlayback();
});

timeSlider.addEventListener('input', () => {
  const timeIndex = parseInt(timeSlider.value);
  timeSelector.value = timeIndex.toString();
  drawChordDiagram(timeIndex, currentDataType);
  stopPlayback();
});

playButton.addEventListener('click', () => {
  if (isPlaying) {
    stopPlayback();
  } else {
    startPlayback();
  }
});

function startPlayback() {
  isPlaying = true;
  playButton.textContent = '⏸ Pause';
  playButton.style.background = '#E24A4A';
  
  // Start from current position or beginning
  let currentIndex = parseInt(timeSlider.value);
  
  playInterval = setInterval(() => {
    currentIndex++;
    if (currentIndex > 18) {
      currentIndex = 0; // Loop back to start
    }
    timeSlider.value = currentIndex;
    timeSelector.value = currentIndex.toString();
    drawChordDiagram(currentIndex, currentDataType);
  }, 800); // Change every 800ms
}

function stopPlayback() {
  isPlaying = false;
  playButton.textContent = '▶ Play';
  playButton.style.background = '#4A90E2';
  if (playInterval) {
    clearInterval(playInterval);
    playInterval = null;
  }
}

// Draw arrival/departure profile chart with axes and interactivity
function drawProfileChart(svgId, profileType, color) {
  const svg = document.getElementById(svgId);
  
  // Check if element exists
  if (!svg) {
    console.warn(`Chart element ${svgId} not found`);
    return;
  }
  
  // Check if data is loaded
  if (!dataLoaded || !eventDataCache[currentEvent] || !eventDataCache[currentEvent].profiles) {
    console.warn(`Profile data not loaded for ${currentEvent}`);
    return;
  }
  
  const profiles = eventDataCache[currentEvent].profiles;
  const vals = profileType === 'arrival' ? profiles.arrival : profiles.departure;
  
  const w = 400, h = 200, p = 40, pTop = 10, pRight = 10;
  const chartWidth = w - p - pRight;
  const chartHeight = h - pTop - p;
  const max = Math.max(...vals, 1);
  
  svg.innerHTML = '';
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  
  // Create tooltip div if it doesn't exist
  let tooltip = document.getElementById(`${svgId}-tooltip`);
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = `${svgId}-tooltip`;
    tooltip.style.cssText = 'position: absolute; background: rgba(0,0,0,0.9); color: white; padding: 8px 12px; border-radius: 4px; font-size: 12px; pointer-events: none; opacity: 0; transition: opacity 0.2s; z-index: 1000; white-space: nowrap;';
    document.body.appendChild(tooltip);
  }
  
  // Draw Y-axis
  const yAxis = document.createElementNS('http://www.w3.org/2000/svg','line');
  yAxis.setAttribute('x1', p);
  yAxis.setAttribute('y1', pTop);
  yAxis.setAttribute('x2', p);
  yAxis.setAttribute('y2', h - p);
  yAxis.setAttribute('stroke', '#666');
  yAxis.setAttribute('stroke-width', '2');
  svg.appendChild(yAxis);
  
  // Draw X-axis
  const xAxis = document.createElementNS('http://www.w3.org/2000/svg','line');
  xAxis.setAttribute('x1', p);
  xAxis.setAttribute('y1', h - p);
  xAxis.setAttribute('x2', w - pRight);
  xAxis.setAttribute('y2', h - p);
  xAxis.setAttribute('stroke', '#666');
  xAxis.setAttribute('stroke-width', '2');
  svg.appendChild(xAxis);
  
  // Y-axis label
  const yLabel = document.createElementNS('http://www.w3.org/2000/svg','text');
  yLabel.setAttribute('x', -h/2);
  yLabel.setAttribute('y', 12);
  yLabel.setAttribute('transform', 'rotate(-90)');
  yLabel.setAttribute('text-anchor', 'middle');
  yLabel.setAttribute('fill', '#333');
  yLabel.setAttribute('font-size', '14');
  yLabel.setAttribute('font-weight', 'bold');
  yLabel.textContent = profileType === 'arrival' ? 'Arrivals' : 'Departures';
  svg.appendChild(yLabel);
  
  // X-axis label
  const xLabel = document.createElementNS('http://www.w3.org/2000/svg','text');
  xLabel.setAttribute('x', w/2);
  xLabel.setAttribute('y', h - 5);
  xLabel.setAttribute('text-anchor', 'middle');
  xLabel.setAttribute('fill', '#333');
  xLabel.setAttribute('font-size', '14');
  xLabel.setAttribute('font-weight', 'bold');
  xLabel.textContent = 'Time of Day';
  svg.appendChild(xLabel);
  
  // Y-axis ticks and labels
  const yTicks = 5;
  for (let i = 0; i <= yTicks; i++) {
    const yPos = h - p - (i / yTicks) * chartHeight;
    const value = Math.round((i / yTicks) * max);
    
    // Tick line
    const tick = document.createElementNS('http://www.w3.org/2000/svg','line');
    tick.setAttribute('x1', p - 5);
    tick.setAttribute('y1', yPos);
    tick.setAttribute('x2', p);
    tick.setAttribute('y2', yPos);
    tick.setAttribute('stroke', '#666');
    tick.setAttribute('stroke-width', '1');
    svg.appendChild(tick);
    
    // Grid line
    const grid = document.createElementNS('http://www.w3.org/2000/svg','line');
    grid.setAttribute('x1', p);
    grid.setAttribute('y1', yPos);
    grid.setAttribute('x2', w - pRight);
    grid.setAttribute('y2', yPos);
    grid.setAttribute('stroke', '#eee');
    grid.setAttribute('stroke-width', '1');
    grid.setAttribute('stroke-dasharray', '2,2');
    svg.appendChild(grid);
    
    // Label
    const label = document.createElementNS('http://www.w3.org/2000/svg','text');
    label.setAttribute('x', p - 8);
    label.setAttribute('y', yPos + 4);
    label.setAttribute('text-anchor', 'end');
    label.setAttribute('fill', '#666');
    label.setAttribute('font-size', '11');
    label.textContent = value;
    svg.appendChild(label);
  }
  
  // Calculate bar width
  const barWidth = chartWidth / vals.length - 2;
  
  // Draw bars with interactivity
  vals.forEach((v, i) => {
    const x = p + i * (chartWidth / vals.length) + 1;
    const barH = (v / max) * chartHeight;
    
    const rect = document.createElementNS('http://www.w3.org/2000/svg','rect');
    rect.setAttribute('x', x);
    rect.setAttribute('y', h - p - barH);
    rect.setAttribute('width', barWidth);
    rect.setAttribute('height', barH);
    rect.setAttribute('fill', color);
    rect.setAttribute('opacity', '0.8');
    rect.setAttribute('class', 'profile-bar');
    rect.style.cursor = 'pointer';
    rect.style.transition = 'all 0.2s ease';
    
    // Hover effects
    rect.addEventListener('mouseenter', function(e) {
      this.setAttribute('opacity', '1');
      this.setAttribute('stroke', '#000');
      this.setAttribute('stroke-width', '2');
      
      // Show tooltip
      const rect = svg.getBoundingClientRect();
      tooltip.style.left = (e.pageX + 10) + 'px';
      tooltip.style.top = (e.pageY - 30) + 'px';
      tooltip.innerHTML = `<strong>${profiles.timeRanges[i]}</strong><br/>${profileType === 'arrival' ? 'Arrivals' : 'Departures'}: <strong>${v}</strong>`;
      tooltip.style.opacity = '1';
    });
    
    rect.addEventListener('mousemove', function(e) {
      tooltip.style.left = (e.pageX + 10) + 'px';
      tooltip.style.top = (e.pageY - 30) + 'px';
    });
    
    rect.addEventListener('mouseleave', function() {
      this.setAttribute('opacity', '0.8');
      this.removeAttribute('stroke');
      tooltip.style.opacity = '0';
    });
    
    // Click to highlight
    rect.addEventListener('click', function() {
      // Remove highlight from all bars
      svg.querySelectorAll('.profile-bar').forEach(bar => {
        bar.setAttribute('opacity', '0.8');
        bar.style.filter = 'none';
      });
      
      // Highlight clicked bar
      this.setAttribute('opacity', '1');
      this.style.filter = 'brightness(1.2)';
    });
    
    svg.appendChild(rect);
  });
  
  // X-axis time labels (show every 3rd hour to avoid crowding)
  vals.forEach((v, i) => {
    if (i % 3 === 0 || i === vals.length - 1) {
      const x = p + i * (chartWidth / vals.length) + barWidth / 2;
      const timeLabel = document.createElementNS('http://www.w3.org/2000/svg','text');
      timeLabel.setAttribute('x', x);
      timeLabel.setAttribute('y', h - p + 12);
      timeLabel.setAttribute('text-anchor', 'middle');
      timeLabel.setAttribute('fill', '#666');
      timeLabel.setAttribute('font-size', '10');
      timeLabel.textContent = profiles.timeRanges[i].split(' - ')[0];
      svg.appendChild(timeLabel);
    }
  });
}

// Legacy draw chart function for other charts
function drawChart(svgId, color){
  const svg = document.getElementById(svgId);
  
  // Check if element exists
  if (!svg) {
    console.warn(`Chart element ${svgId} not found`);
    return;
  }
  
  const w = 400, h = 160, p = 20;
  const vals = Array.from({length: 8}, () => Math.random() * 100 + 20);
  const max = Math.max(...vals);
  
  svg.innerHTML = '';
  vals.forEach((v, i) => {
    const x = p + i * 40;
    const barH = (v / max) * (h - p * 2);
    
    const rect = document.createElementNS('http://www.w3.org/2000/svg','rect');
    rect.setAttribute('x', x);
    rect.setAttribute('y', h - p - barH);
    rect.setAttribute('width', 30);
    rect.setAttribute('height', barH);
    rect.setAttribute('fill', color);
    
    svg.appendChild(rect);
  });
}

// Display special event data
function displaySpecialEventData() {
  const container = document.getElementById('specialEventData');
  
  if (!container) {
    console.warn('Special event data container not found');
    return;
  }
  
  if (!dataLoaded || !eventDataCache[currentEvent] || !eventDataCache[currentEvent].specialEvent) {
    container.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Loading special event data...</p>';
    return;
  }
  
  const specialEvent = eventDataCache[currentEvent].specialEvent;
  
  // Format the data for display
  const eventBoardings = specialEvent['EVENT BOARDINGS']?.replace(/,/g, '') || '0';
  const dayRidership = specialEvent['DAY OF EVENT RIDERSHIP']?.replace(/,/g, '') || '0';
  const avgRidership = specialEvent['AVERAGE MONTHLY DAILY RIDERSHIP']?.replace(/,/g, '') || '0';
  
  // Calculate increase/decrease percentage if avg ridership is available
  let ridershipChange = '';
  if (avgRidership !== '0' && avgRidership !== ' -') {
    const increase = ((parseInt(dayRidership) - parseInt(avgRidership)) / parseInt(avgRidership) * 100).toFixed(1);
    const changeColor = increase > 0 ? '#E24A4A' : '#50C878';
    const changeIcon = increase > 0 ? '↗️' : '↘️';
    ridershipChange = `<p style="color: ${changeColor}; font-weight: bold; margin: 8px 0;">${changeIcon} ${Math.abs(increase)}% vs average</p>`;
  }
  
  container.innerHTML = `
    <div style="padding: 15px;">
      <h4 style="margin: 0 0 10px 0; color: #333; font-size: 16px;">${specialEvent.EVENT || 'Special Event'}</h4>
      <div style="font-size: 13px; line-height: 1.4;">
        <p style="margin: 5px 0;"><strong>Date:</strong> ${specialEvent.DATE || 'N/A'}</p>
        <p style="margin: 5px 0;"><strong>Time:</strong> ${specialEvent['TIME OF EVENT'] || 'N/A'}</p>
        <p style="margin: 5px 0;"><strong>Event Boardings:</strong> ${parseInt(eventBoardings).toLocaleString()}</p>
        <p style="margin: 5px 0;"><strong>Day Ridership:</strong> ${parseInt(dayRidership).toLocaleString()}</p>
        ${avgRidership !== '0' && avgRidership !== ' -' ? `<p style="margin: 5px 0;"><strong>Avg Daily:</strong> ${parseInt(avgRidership).toLocaleString()}</p>` : ''}
        ${ridershipChange}
        <p style="margin: 8px 0 0 0; font-size: 11px; color: #666;"><strong>Timeframe:</strong> ${specialEvent.TIMEFRAME || 'N/A'}</p>
      </div>
    </div>
  `;
}

// Update all charts and data
function update(){
  if (dataLoaded) {
    drawChordDiagram('all', 'trips');
    drawProfileChart('arrivalChart', 'arrival', 'var(--good)');
    drawProfileChart('departureChart', 'departure', 'var(--med)');
    displaySpecialEventData();
  }
  drawChart('snapshotChart', 'var(--avg)');
}

// Post-Event Analysis Functions
let postEventDataCache = {};

// Load post-event data (using same data for now)
async function loadPostEventData(eventName) {
  if (postEventDataCache[eventName]) {
    return postEventDataCache[eventName];
  }
  
  try {
    // For now, use the same data as prior events
    // This will be updated later with actual post-event data
    const data = await loadEventData(eventName);
    postEventDataCache[eventName] = data;
    return data;
  } catch (error) {
    console.error('Error loading post-event data:', error);
    throw error;
  }
}

// Populate post-event selectors (using same logic as prior events)
function populatePostEventSelectors() {
  if (!postEventDataCache[postEventSel.value]) return;
  
  const data = postEventDataCache[postEventSel.value];
  
  // Populate origin and destination dropdowns
  if (postOriginSelect && postDestinationSelect) {
    // Clear existing options
    postOriginSelect.innerHTML = '<option value="">Select Origin</option>';
    postDestinationSelect.innerHTML = '<option value="">Select Destination</option>';
    
    // Add unique origins and destinations
    const origins = [...new Set(data.odData.map(d => d.origin))];
    const destinations = [...new Set(data.odData.map(d => d.destination))];
    
    origins.forEach(origin => {
      const option = document.createElement('option');
      option.value = origin;
      option.textContent = origin;
      postOriginSelect.appendChild(option);
    });
    
    destinations.forEach(destination => {
      const option = document.createElement('option');
      option.value = destination;
      option.textContent = destination;
      postDestinationSelect.appendChild(option);
    });
  }
  
  // Populate hour dropdown
  if (postHourSelect) {
    postHourSelect.innerHTML = '<option value="">Select Hour</option>';
    timeLabels.forEach(time => {
      const option = document.createElement('option');
      option.value = time;
      option.textContent = time;
      postHourSelect.appendChild(option);
    });
  }
}

// Render post-event filtered results
function renderPostEventFilteredResults() {
  if (!postEventDataCache[postEventSel.value]) return;
  
  const origin = postOriginSelect ? postOriginSelect.value : '';
  const destination = postDestinationSelect ? postDestinationSelect.value : '';
  const hour = postHourSelect ? postHourSelect.value : '';
  
  if (!origin || !destination || !hour) {
    if (postRouteResults) {
      postRouteResults.innerHTML = '<div style="text-align:center; color:#666; padding:20px;">Select origin, destination, and hour to view post-event performance.</div>';
    }
    hidePostEventRouteMap();
    return;
  }
  
  const data = postEventDataCache[postEventSel.value];
  const filteredData = data.odData.filter(d => 
    d.origin === origin && d.destination === destination && d.time === hour
  );
  
  if (filteredData.length === 0) {
    if (postRouteResults) {
      postRouteResults.innerHTML = '<div style="padding: 16px; color:#666;">No data found for the selected origin, destination, and hour combination.</div>';
    }
    hidePostEventRouteMap();
    return;
  }
  
  // Display results
  if (postRouteResults) {
    const result = filteredData[0];
    postRouteResults.innerHTML = `
      <div style="padding: 16px;">
        <h4 style="margin: 0 0 10px 0; color: #333;">Post-Event Analysis Results</h4>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
          <div style="padding: 10px; background: #f5f5f5; border-radius: 6px;">
            <div style="font-weight: 600; color: #333;">Origin</div>
            <div style="font-size: 14px; color: #666;">${result.origin}</div>
          </div>
          <div style="padding: 10px; background: #f5f5f5; border-radius: 6px;">
            <div style="font-weight: 600; color: #333;">Destination</div>
            <div style="font-size: 14px; color: #666;">${result.destination}</div>
          </div>
          <div style="padding: 10px; background: #f5f5f5; border-radius: 6px;">
            <div style="font-weight: 600; color: #333;">Time Period</div>
            <div style="font-size: 14px; color: #666;">${result.time}</div>
          </div>
          <div style="padding: 10px; background: #f5f5f5; border-radius: 6px;">
            <div style="font-weight: 600; color: #333;">Trips</div>
            <div style="font-size: 18px; color: #1976d2;">${result.trips}</div>
          </div>
        </div>
      </div>
    `;
  }
  
  // Show route map
  showPostEventRouteMap(result.origin, result.destination, result);
}

// Show post-event route map
function showPostEventRouteMap(origin, destination, routeData) {
  if (!postRouteMapDiv || !postMapContainer) return;
  
  postRouteMapDiv.style.display = 'block';
  
  // Create a simple map visualization (same as prior events for now)
  const mapHtml = `
    <div style="padding: 20px; text-align: center;">
      <h4 style="margin: 0 0 10px 0; color: #333;">Post-Event Route: ${origin} → ${destination}</h4>
      <div style="display: flex; align-items: center; justify-content: center; gap: 20px; margin: 20px 0;">
        <div style="padding: 10px; background: #e3f2fd; border-radius: 6px; min-width: 120px;">
          <div style="font-weight: 600; color: #1976d2;">Origin</div>
          <div style="font-size: 14px; color: #666;">${origin}</div>
        </div>
        <div style="flex: 1; height: 2px; background: linear-gradient(to right, #1976d2, #ff9800); position: relative;">
          <div style="position: absolute; right: -8px; top: -6px; width: 0; height: 0; border-left: 8px solid #ff9800; border-top: 6px solid transparent; border-bottom: 6px solid transparent;"></div>
        </div>
        <div style="padding: 10px; background: #fff3e0; border-radius: 6px; min-width: 120px;">
          <div style="font-weight: 600; color: #f57c00;">Destination</div>
          <div style="font-size: 14px; color: #666;">${destination}</div>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-top: 20px;">
        <div style="padding: 10px; background: #f5f5f5; border-radius: 6px;">
          <div style="font-weight: 600; color: #333;">Time Period</div>
          <div style="font-size: 14px; color: #666;">${routeData.time || 'N/A'}</div>
        </div>
        <div style="padding: 10px; background: #f5f5f5; border-radius: 6px;">
          <div style="font-weight: 600; color: #333;">Trips</div>
          <div style="font-size: 18px; color: #1976d2;">${routeData.trips || 'N/A'}</div>
        </div>
      </div>
    </div>
  `;
  
  postMapContainer.innerHTML = mapHtml;
}

// Hide post-event route map
function hidePostEventRouteMap() {
  if (postRouteMapDiv) {
    postRouteMapDiv.style.display = 'none';
  }
}

// Draw post-event profile chart
function drawPostEventProfileChart(containerId, type, color) {
  // For now, use the same chart logic as prior events
  // This will be updated later with actual post-event data
  drawProfileChart(containerId, type, color);
}

// Initialize the application
initializeData();
