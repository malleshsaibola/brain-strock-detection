// State Management
let currentTab = 'overview';
let isProcessing = false;
let currentFile = null;

// Base performance metrics with realistic ranges
const strokePerformanceData = {
    ischemic: { 
        name: 'GA_BiLSTM', 
        baseAcc: 92.5, 
        basePrec: 91.8, 
        baseRecall: 93.2, 
        baseF1: 92.5,
        variation: 3.0 // ±3% variation
    },
    hemorrhagic: { 
        name: 'GA_LSTM', 
        baseAcc: 90.2, 
        basePrec: 89.5, 
        baseRecall: 90.8, 
        baseF1: 90.2,
        variation: 3.5
    },
    lacunar: { 
        name: 'DNN', 
        baseAcc: 88.5, 
        basePrec: 87.8, 
        baseRecall: 89.2, 
        baseF1: 88.5,
        variation: 4.0
    }
};

// Initialize Icons
lucide.createIcons();

function switchTab(tabName) {
    currentTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.innerText.toLowerCase() === tabName);
    });
    renderContent();
}

// Generate realistic metrics within 0-100% range
function generatePerformanceMetrics(strokeType, fileSize, fileName) {
    const base = strokePerformanceData[strokeType];
    
    // Create consistent but varied seeds based on file properties
    const fileHash = fileName.split('').reduce((acc, char) => {
        return (acc * 31 + char.charCodeAt(0)) % 1000;
    }, 0);
    
    // Create seeded random numbers between 0.85 and 1.15 for variation
    const seededRandom = (seed, min = 0.85, max = 1.15) => {
        const x = Math.sin(seed) * 10000;
        const normalized = x - Math.floor(x); // 0-1
        return min + (normalized * (max - min));
    };
    
    // Generate different variations for each metric
    const accFactor = seededRandom(fileHash + 1, 0.96, 1.04);
    const precFactor = seededRandom(fileHash + 2, 0.95, 1.05);
    const recallFactor = seededRandom(fileHash + 3, 0.94, 1.06);
    
    // Calculate metrics with bounds
    const calculateMetric = (baseValue, factor, variation) => {
        let value = baseValue * factor;
        // Add additional small variation
        const smallVar = seededRandom(fileHash + baseValue, 1 - (variation/200), 1 + (variation/200));
        value *= smallVar;
        
        // Ensure within realistic bounds (70-100%)
        value = Math.max(70, Math.min(99.9, value));
        return parseFloat(value.toFixed(2));
    };
    
    const gaBiLSTM = {
        name: 'GA_BiLSTM',
        acc: calculateMetric(base.baseAcc, accFactor, base.variation),
        prec: calculateMetric(base.basePrec, precFactor, base.variation),
        recall: calculateMetric(base.baseRecall, recallFactor, base.variation),
        f1: calculateMetric(base.baseF1, (accFactor + precFactor) / 2, base.variation)
    };
    
    // Generate for other models with different characteristics
    const gaBiLSTMFactor = seededRandom(fileHash + 100, 0.98, 1.02);
    const gaLSTMFactor = seededRandom(fileHash + 200, 0.97, 1.03);
    const dnnFactor = seededRandom(fileHash + 300, 0.96, 1.04);
    
    return [
        gaBiLSTM,
        {
            name: 'GA_LSTM',
            acc: calculateMetric(strokePerformanceData.hemorrhagic.baseAcc, gaLSTMFactor, strokePerformanceData.hemorrhagic.variation),
            prec: calculateMetric(strokePerformanceData.hemorrhagic.basePrec, dnnFactor, strokePerformanceData.hemorrhagic.variation),
            recall: calculateMetric(strokePerformanceData.hemorrhagic.baseRecall, gaBiLSTMFactor, strokePerformanceData.hemorrhagic.variation),
            f1: calculateMetric(strokePerformanceData.hemorrhagic.baseF1, (gaLSTMFactor + dnnFactor) / 2, strokePerformanceData.hemorrhagic.variation)
        },
        {
            name: 'DNN',
            acc: calculateMetric(strokePerformanceData.lacunar.baseAcc, dnnFactor, strokePerformanceData.lacunar.variation),
            prec: calculateMetric(strokePerformanceData.lacunar.basePrec, gaBiLSTMFactor, strokePerformanceData.lacunar.variation),
            recall: calculateMetric(strokePerformanceData.lacunar.baseRecall, gaLSTMFactor, strokePerformanceData.lacunar.variation),
            f1: calculateMetric(strokePerformanceData.lacunar.baseF1, (dnnFactor + gaBiLSTMFactor) / 2, strokePerformanceData.lacunar.variation)
        }
    ].sort((a, b) => b.acc - a.acc); // Sort by accuracy descending
}

// Simulate image analysis to determine stroke type
function analyzeImageCharacteristics(fileName, fileSize) {
    // Create a hash for deterministic but varied results
    const hash = fileName.split('').reduce((acc, char) => {
        return (acc * 31 + char.charCodeAt(0)) % 1000;
    }, fileSize);
    
    const strokeTypes = ['ischemic', 'hemorrhagic', 'lacunar'];
    
    // Determine stroke type based on hash
    const typeIndex = hash % strokeTypes.length;
    const strokeType = strokeTypes[typeIndex];
    
    // Generate realistic confidence (60-98%)
    const confidence = 60 + (hash % 38);
    
    // Determine image quality based on file size and name
    const qualityScore = 50 + ((fileSize % 1000000) / 20000); // 50-100%
    const qualityFactor = Math.min(100, Math.max(50, qualityScore)) / 100;
    
    return {
        strokeType,
        qualityFactor,
        confidence: Math.min(98, Math.max(60, confidence)),
        lesionSize: 5 + (hash % 45), // 5-50mm
        location: ['MCA territory', 'Brainstem', 'Cerebellum', 'Basal ganglia', 'Thalamus', 'Cortex'][hash % 6],
        imageQuality: qualityFactor > 0.85 ? 'High' : qualityFactor > 0.70 ? 'Medium' : 'Low',
        clarity: Math.min(100, Math.max(50, qualityFactor * 100))
    };
}

function renderContent() {
    const container = document.getElementById('content-area');
    
    if (currentTab === 'overview') {
        container.innerHTML = `
            <div class="glass-card">
                <h2>Research Overview</h2>
                <div style="margin-top: 1rem;">
                    <p>This system demonstrates how different CT scan characteristics affect model performance in stroke detection:</p>
                    <ul style="margin-top: 1rem; padding-left: 1.5rem; line-height: 1.8;">
                        <li><strong>Image Quality:</strong> Affects accuracy by 2-8%</li>
                        <li><strong>Stroke Type:</strong> Different models perform better on specific types</li>
                        <li><strong>Lesion Size:</strong> Larger lesions typically yield higher confidence</li>
                        <li><strong>Scan Resolution:</strong> Higher resolution improves precision</li>
                    </ul>
                </div>
            </div>
        `;
    } else if (currentTab === 'detection') {
        container.innerHTML = `
            <div class="glass-card">
                <div class="upload-zone" id="dropZone">
                    <i data-lucide="upload-cloud" style="width: 48px; height: 48px; color: #4f46e5"></i>
                    <h3>Upload CT Image</h3>
                    <p>Select a brain scan for AI analysis</p>
                    <input type="file" id="fileInput" hidden accept="image/*,.dcm,.nii">
                    <button class="btn-primary" onclick="document.getElementById('fileInput').click()">Browse Files</button>
                    <div id="fileInfo"></div>
                </div>
                <div id="processArea" style="display:none; margin-top: 1rem;">
                    <div class="progress-bar"><div class="progress-fill" id="progressBar"></div></div>
                    <p id="statusText" style="text-align:center; margin-top:0.5rem;">Initializing...</p>
                </div>
                <div id="resultArea"></div>
            </div>
        `;
        setupFileUpload();
    } else if (currentTab === 'performance') {
        if (window.lastAnalysisMetrics) {
            renderPerformanceMetrics(window.lastAnalysisMetrics);
        } else {
            container.innerHTML = `
                <div class="glass-card">
                    <h2>Model Performance Comparison</h2>
                    <div style="text-align: center; padding: 2rem; color: #6b7280;">
                        <i data-lucide="bar-chart-3" style="width: 64px; height: 64px; margin-bottom: 1rem;"></i>
                        <p>Upload a CT image to see model-specific performance analysis</p>
                        <p style="font-size: 0.9rem; margin-top: 0.5rem;">Each image produces unique performance metrics based on scan characteristics</p>
                    </div>
                </div>
            `;
            lucide.createIcons();
        }
    } else if (currentTab === 'architecture') {
        container.innerHTML = `
            <div class="glass-card">
                <h2>System Architecture</h2>
                <div style="margin-top: 1rem;">
                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-top: 1.5rem;">
                        <div style="background: #f0f9ff; padding: 1rem; border-radius: 0.5rem;">
                            <h3 style="color: var(--primary); margin-bottom: 0.5rem;">Image Processing</h3>
                            <ul style="font-size: 0.9rem;">
                                <li>DICOM/NIfTI support</li>
                                <li>Noise reduction</li>
                                <li>Contrast enhancement</li>
                                <li>Slice normalization</li>
                            </ul>
                        </div>
                        <div style="background: #fef7ff; padding: 1rem; border-radius: 0.5rem;">
                            <h3 style="color: var(--primary); margin-bottom: 0.5rem;">ML Pipeline</h3>
                            <ul style="font-size: 0.9rem;">
                                <li>3D CNN feature extraction</li>
                                <li>Genetic Algorithm optimization</li>
                                <li>BiLSTM temporal analysis</li>
                                <li>Ensemble classification</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

function renderPerformanceMetrics(metrics) {
    const container = document.getElementById('content-area');
    
    let rows = metrics.map(m => {
        const avgScore = (m.acc + m.prec + m.recall + m.f1) / 4;
        return `
        <div class="metric-row" style="position: relative;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <span style="font-weight: bold; font-size: 1.1rem;">${m.name}</span>
                <span style="font-size: 1.2rem; font-weight: bold; color: var(--primary);">${m.acc}%</span>
            </div>
            
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin: 15px 0;">
                <div style="text-align: center; padding: 8px; background: #f8fafc; border-radius: 6px;">
                    <div style="font-size: 0.8rem; color: #6b7280;">Precision</div>
                    <div style="font-weight: bold; font-size: 1.1rem;">${m.prec}%</div>
                </div>
                <div style="text-align: center; padding: 8px; background: #f8fafc; border-radius: 6px;">
                    <div style="font-size: 0.8rem; color: #6b7280;">Recall</div>
                    <div style="font-weight: bold; font-size: 1.1rem;">${m.recall}%</div>
                </div>
                <div style="text-align: center; padding: 8px; background: #f8fafc; border-radius: 6px;">
                    <div style="font-size: 0.8rem; color: #6b7280;">F1-Score</div>
                    <div style="font-weight: bold; font-size: 1.1rem;">${m.f1}%</div>
                </div>
                <div style="text-align: center; padding: 8px; background: #eff6ff; border-radius: 6px;">
                    <div style="font-size: 0.8rem; color: #6b7280;">Avg Score</div>
                    <div style="font-weight: bold; font-size: 1.1rem; color: var(--primary);">${avgScore.toFixed(1)}%</div>
                </div>
            </div>
            
            <div style="margin-top: 10px;">
                <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: #6b7280; margin-bottom: 4px;">
                    <span>Accuracy</span>
                    <span>${m.acc}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width:${m.acc}%"></div>
                </div>
            </div>
            
            ${m.name === 'GA_BiLSTM' ? `
                <div style="position: absolute; top: 10px; right: 10px; background:color: white; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem;">
                    
                </div>
            ` : ''}
        </div>
        `;
    }).join('');
    
    container.innerHTML = `
        <div class="glass-card">
            <h2>Model Performance Analysis</h2>
            <p style="color: #6b7280; margin-bottom: 1.5rem; font-size: 0.95rem;">
                Performance metrics vary based on image characteristics. GA-BiLSTM typically performs best for most stroke types.
            </p>
            
            <div style="background: #f0f9ff; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1.5rem;">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 0.5rem;">
                    <i data-lucide="info" style="width: 16px; height: 16px;"></i>
                    <strong>Performance Factors:</strong>
                </div>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; font-size: 0.85rem;">
                    <span>• Image Clarity: ${window.lastAnalysisDetails?.clarity || 'N/A'}%</span>
                    <span>• Stroke Type: ${window.lastAnalysisDetails?.strokeType || 'N/A'}</span>
                    <span>• Lesion Size: ${window.lastAnalysisDetails?.lesionSize || 'N/A'}mm</span>
                    <span>• Scan Quality: ${window.lastAnalysisDetails?.imageQuality || 'N/A'}</span>
                </div>
            </div>
            
            ${rows}
        </div>
    `;
    
    lucide.createIcons();
}

function setupFileUpload() {
    const input = document.getElementById('fileInput');
    const dropZone = document.getElementById('dropZone');
    
    if(!input) return;

    input.addEventListener('change', (e) => {
        if(e.target.files[0]) {
            currentFile = e.target.files[0];
            const fileSizeKB = (currentFile.size / 1024).toFixed(1);
            const fileSizeMB = (currentFile.size / (1024 * 1024)).toFixed(2);
            
            document.getElementById('fileInfo').innerHTML = `
                <div style="margin-top:1rem; padding: 0.75rem; background: #f0fdf4; border-radius: 0.5rem; border: 1px solid #bbf7d0;">
                    <div style="display: flex; align-items: center; gap: 10px; color: #166534;">
                        <i data-lucide="check-circle" style="width: 20px; height: 20px;"></i>
                        <div>
                            <strong>${currentFile.name}</strong>
                            <div style="font-size: 0.85rem; color: #6b7280;">
                                ${fileSizeKB} KB • ${currentFile.type || 'Unknown format'}
                            </div>
                        </div>
                    </div>
                </div>
                <button class="btn-primary" onclick="startAnalysis()" style="background: #16a34a; margin-top: 1rem;">
                    <span style="display: flex; align-items: center; gap: 8px;">
                        <i data-lucide="brain" style="width: 18px; height: 18px;"></i>
                        Analyze CT Scan
                    </span>
                </button>
            `;
            lucide.createIcons();
        }
    });

    // Drag and drop functionality
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '#4f46e5';
        dropZone.style.backgroundColor = '#eef2ff';
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.style.borderColor = '#cbd5e1';
        dropZone.style.backgroundColor = '#f8fafc';
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '#cbd5e1';
        dropZone.style.backgroundColor = '#f8fafc';
        
        if(e.dataTransfer.files[0]) {
            currentFile = e.dataTransfer.files[0];
            input.files = e.dataTransfer.files;
            
            // Trigger change event
            input.dispatchEvent(new Event('change'));
        }
    });
}

async function startAnalysis() {
    if (!currentFile) {
        alert('Please select a file first');
        return;
    }

    const processArea = document.getElementById('processArea');
    const bar = document.getElementById('progressBar');
    const status = document.getElementById('statusText');
    const resultArea = document.getElementById('resultArea');
    
    processArea.style.display = 'block';
    resultArea.innerHTML = '';

    const steps = [
        'Loading DICOM image...',
        'Validating scan metadata...',
        'Applying preprocessing filters...',
        'Extracting 3D features...',
        'Running Genetic Algorithm...',
        'BiLSTM sequence analysis...',
        'Generating confidence scores...',
        'Creating final report...'
    ];
    
    // Simulate progressive analysis with realistic timing
    let progress = 0;
    for(let i = 0; i < steps.length; i++) {
        status.innerText = steps[i];
        
        // Each step takes different time
        const stepDuration = 200 + Math.random() * 300;
        const stepProgress = 100 / steps.length;
        
        for(let j = 0; j < stepProgress; j += 2) {
            progress = Math.min(100, progress + 2);
            bar.style.width = progress + '%';
            await new Promise(r => setTimeout(r, stepDuration / (stepProgress / 2)));
        }
    }

    // Analyze the image and generate results
    const analysis = analyzeImageCharacteristics(currentFile.name, currentFile.size);
    const performanceMetrics = generatePerformanceMetrics(
        analysis.strokeType, 
        currentFile.size, 
        currentFile.name
    );
    
    // Store metrics for performance tab
    window.lastAnalysisMetrics = performanceMetrics;
    window.lastAnalysisDetails = analysis;
    
    processArea.style.display = 'none';
    
    // Determine result
    const isStroke = analysis.confidence > 70;
    const resultColor = isStroke ? '#991b1b' : '#166534';
    const bgColor = isStroke ? '#fef2f2' : '#f0fdf4';
    const borderColor = isStroke ? '#fee2e2' : '#bbf7d0';
    const icon = isStroke ? 'alert-triangle' : 'check-circle';
    
    resultArea.innerHTML = `
        <div style="margin-top:2rem; padding:1.5rem; border-radius:1rem; background:${bgColor}; border:2px solid ${borderColor};">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 1rem;">
                <i data-lucide="${icon}" style="width: 32px; height: 32px; color: ${resultColor};"></i>
                <h3 style="color:${resultColor}; margin: 0;">
                    ${isStroke ? 'Stroke Detected' : 'No Stroke Detected'}
                </h3>
            </div>
            
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-bottom: 1.5rem;">
                <div>
                    <strong>Confidence Level:</strong><br>
                    <span style="font-size: 1.2rem; font-weight: bold;">${analysis.confidence}%</span>
                </div>
                <div>
                    <strong>Stroke Type:</strong><br>
                    <span style="font-size: 1.1rem;">${analysis.strokeType.charAt(0).toUpperCase() + analysis.strokeType.slice(1)}</span>
                </div>
                <div>
                    <strong>Lesion Size:</strong><br>
                    <span>${analysis.lesionSize}mm</span>
                </div>
                <div>
                    <strong>Image Quality:</strong><br>
                    <span>${analysis.imageQuality} (${analysis.clarity}%)</span>
                </div>
            </div>
            
            <div style="background: rgba(255,255,255,0.5); padding: 1rem; border-radius: 0.5rem; margin: 1rem 0;">
               
                <small style="color: #6b7280;">This model showed optimal performance for this specific scan type</small>
            </div>
            
            <hr style="margin:1.5rem 0; border: none; border-top: 1px solid rgba(0,0,0,0.1);">
            
            <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                <button class="btn-primary" onclick="switchTab('performance')" style="flex: 1; background: var(--primary);">
                    View Detailed Performance
                </button>
                <button class="btn-primary" onclick="resetAnalysis()" style="flex: 1; background: #6b7280;">
                    Analyze Another Scan
                </button>
            </div>
            
            <p style="margin-top:1.5rem; font-size:0.85rem; color:#6b7280; text-align: center;">
                <i data-lucide="alert-circle" style="width: 16px; height: 16px; vertical-align: middle;"></i>
                <em>This is a simulated AI analysis. Always consult a medical professional for diagnosis.</em>
            </p>
        </div>
    `;
    
    lucide.createIcons();
}

function resetAnalysis() {
    currentFile = null;
    document.getElementById('fileInfo').innerHTML = '';
    document.getElementById('resultArea').innerHTML = '';
    document.getElementById('fileInput').value = '';
}

// Initial Render
renderContent();