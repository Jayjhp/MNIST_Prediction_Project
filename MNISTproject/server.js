const express = require('express');
const tf = require('@tensorflow/tfjs-node-gpu');
const multer = require('multer');
const { Image, createCanvas } = require('canvas');
const fs = require('fs');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const canvas = createCanvas(28, 28);
const ctx = canvas.getContext('2d');
const upload = multer({ dest: 'uploads/' });

app.use(express.static('public'));

// 이미지 로드 함수
async function loadImage(filepath) {
    var img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.onerror = err => { throw err };
    img.src = filepath;

    const image = tf.browser.fromPixels(canvas).mean(2)
        .toFloat()
        .expandDims(0)
        .expandDims(-1);
    return image;
}

// 모델 로드 함수
async function loadModel() {
    const model = await tf.loadLayersModel('file://./jstestmodel/model.json');
    return model;
}

// 예측 함수
async function prediction(imgFile) {
    const model = await loadModel();
    await sleep(1000);  // 1초 대기
    const result = await model.predict(imgFile).as1D().argMax().data();
    return Array.from(result);
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// 소켓 통신 처리
io.on('connection', function (socket) {
    socket.on("upload", (file) => {
        fs.writeFile(__dirname + "/uploads/" + file.Name, file.Data, (err) => {
            if (err) {
                console.log("파일 저장 오류:", err);
                socket.emit("isfinish", { error: "파일 저장에 실패했습니다" });
                return;
            }
            const filepath = __dirname + "/uploads/" + file.Name;
            loadImage(filepath).then(
                imgData => prediction(imgData).then(
                    result => socket.emit("isfinish", result)
                )
            );
        });
    });
});

// 업로드 라우터
app.post('/upload', upload.single('image'), (req, res) => {
    const imagePath = req.file.path;
    loadImage(imagePath).then(
        img => prediction(img).then(
            result => res.json(result)
        )
    );
});

// 기본 페이지
app.get('/', (req, res) => {
    res.sendFile(__dirname + "/public/index.html");
});

server.listen(3000, () => {
    console.log('Server is running on port 3000');
});
