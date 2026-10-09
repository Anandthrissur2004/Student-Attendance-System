import cv2
cap = cv2.VideoCapture(2)

if not cap.isOpened():
    print("Camera not opening")
else:
    print("Camera opened successfully")

while True:
    ret, frame = cap.read()
    if not ret:
        break

    cv2.imshow("Test Camera", frame)

    if cv2.waitKey(1) == 27:  # ESC key
        break

cap.release()
cv2.destroyAllWindows()