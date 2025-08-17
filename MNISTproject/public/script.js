document.getElementById('uploadForm').addEventListener('submit', function(event) {
    event.preventDefault(); // 기본 폼 제출 방지
    const form = event.target;
    const formData = new FormData(form);

    fetch('/upload', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json()) // 서버에서 예측 결과 받아오기
    .then(data => {
        const resultDiv = document.getElementById('resultDiv');
        resultDiv.innerHTML = ""; // 이전 결과 초기화

        // 업로드된 이미지 표시
        const uploadedImage = document.createElement('img');
        uploadedImage.id = 'uploadedImage';
        uploadedImage.src = URL.createObjectURL(formData.get('image'));
        resultDiv.appendChild(uploadedImage);

        // 예측 결과 표시
        resultDiv.innerHTML += `
            <h3>Prediction Result:</h3>
            <p><strong>Predicted Class:</strong> ${data}</p>
        `;
    })
    .catch(error => {
        console.error('Error:', error);
    });
});
