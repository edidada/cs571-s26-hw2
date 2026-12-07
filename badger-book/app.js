let students = [];

function buildStudents(studs) {
	const container = document.getElementById("students");
	container.replaceChildren();
	document.getElementById("num-results").innerText = studs.length;
	for (const student of studs) {
		const card = document.createElement("article");
		card.className = "col-12 col-md-6 col-lg-4 col-xl-3";
		const name = document.createElement("h2");
		name.innerText = `${student.name.first} ${student.name.last}`;
		card.appendChild(name);
		for (const text of [
			`Major: ${student.major}`,
			`Credits: ${student.numCredits}`,
			student.fromWisconsin ? "From Wisconsin" : "Not from Wisconsin"
		]) {
			const paragraph = document.createElement("p");
			paragraph.innerText = text;
			card.appendChild(paragraph);
		}
		const interests = document.createElement("ul");
		for (const interest of student.interests) {
			const item = document.createElement("li");
			const button = document.createElement("button");
			button.type = "button";
			button.innerText = interest;
			button.addEventListener("click", () => {
				document.getElementById("search-name").value = "";
				document.getElementById("search-major").value = "";
				document.getElementById("search-interest").value = interest;
				handleSearch();
			});
			item.appendChild(button);
			interests.appendChild(item);
		}
		card.appendChild(interests);
		container.appendChild(card);
	}
}

function handleSearch(e) {
	e?.preventDefault();
	const name = document.getElementById("search-name").value.trim().toLowerCase();
	const major = document.getElementById("search-major").value.trim().toLowerCase();
	const interest = document.getElementById("search-interest").value.trim().toLowerCase();
	buildStudents(students.filter(student =>
		`${student.name.first} ${student.name.last}`.toLowerCase().includes(name) &&
		student.major.toLowerCase().includes(major) &&
		(!interest || student.interests.some(value => value.toLowerCase().includes(interest)))
	));
}

document.getElementById("search-btn").addEventListener("click", handleSearch);

fetch("https://cs571api.cs.wisc.edu/rest/s26/hw2/students", {
	headers: {"X-CS571-ID": CS571.getBadgerId()}
})
	.then(response => {
		if (!response.ok) throw new Error(`Student request failed: ${response.status}`);
		return response.json();
	})
	.then(data => {
		students = data;
		console.log(students);
		buildStudents(students);
	})
	.catch(error => {
		console.error("Unable to load students.", error);
		buildStudents([]);
		const message = document.createElement("p");
		message.setAttribute("role", "alert");
		message.innerText = "Unable to load students. Please try again.";
		document.getElementById("students").appendChild(message);
	});
