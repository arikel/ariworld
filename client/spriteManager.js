
// ARIWORLD SPRITE MANAGER

window.spriteManager = {

	// LOADED SPRITE DEFINITIONS, INDEXED BY ID.
	definitions: new Map(),

	// LOADED SPRITESHEET IMAGES, INDEXED BY URL.
	images: new Map(),

	// LOAD AND REGISTER ONE SPRITE DEFINITION.
	async loadDefinition(url) {

		// LOAD THE JSON FILE.
		const response = await fetch(url);

		if (!response.ok) {
			throw new Error(
				`Could not load sprite definition: ${url}`
			);
		}

		const definition = await response.json();

		// VALIDATE THE BASIC DEFINITION.
		if (
			definition.version !== 1 ||
			typeof definition.id !== "string" ||
			typeof definition.image !== "string" ||
			!Number.isInteger(definition.frameWidth) ||
			!Number.isInteger(definition.frameHeight) ||
			definition.frameWidth <= 0 ||
			definition.frameHeight <= 0 ||
			!definition.animations ||
			typeof definition.animations !== "object"
		) {
			throw new Error(
				`Invalid sprite definition: ${url}`
			);
		}

		// RESOLVE THE IMAGE PATH RELATIVE TO THE JSON FILE.
		const imageURL = new URL(
			definition.image,
			response.url
		).href;

		// LOAD THE IMAGE, REUSING AN EXISTING LOAD IF POSSIBLE.
		let imagePromise = this.images.get(imageURL);

		if (!imagePromise) {

			imagePromise = new Promise((resolve, reject) => {

				const image = new Image();

				image.onload = () => resolve(image);

				image.onerror = () => reject(
					new Error(`Could not load spritesheet: ${imageURL}`)
				);

				image.src = imageURL;
			});

			this.images.set(imageURL, imagePromise);
		}

		let image;

		try {
			image = await imagePromise;
		} catch (error) {
			this.images.delete(imageURL);
			throw error;
		}

		// STORE THE LOADED DEFINITION.
		const sprite = {
			...definition,
			imageURL,
			image
		};

		this.definitions.set(definition.id, sprite);

		console.log(
			`Sprite definition loaded: ${definition.id}`
		);

		return sprite;
	},

	// GET AN ALREADY LOADED SPRITE DEFINITION.
	getDefinition(id) {
		return this.definitions.get(id) || null;
	}
};
