import React, { useRef, useState, useEffect } from "react";

// Helper to get a path (array of child indices) from a root to a specific node
const getPathToNode = (node, root) => {
  const path = [];
  let currentNode = node;
  while (currentNode && currentNode !== root) {
    const parent = currentNode.parentNode;
    if (!parent) break; // Should not happen if within root
    const children = Array.from(parent.childNodes);
    const index = children.indexOf(currentNode);
    if (index === -1) {
      // This might happen if node was removed/replaced, return empty path
      return [];
    }
    path.unshift(index); // Add to the beginning
    currentNode = parent;
  }
  return path;
};

// Helper to get a node from a path (array of child indices) relative to a root
const getNodeFromPath = (path, root) => {
  let currentNode = root;
  for (let i = 0; i < path.length; i++) {
    const index = path[i];
    if (!currentNode || index >= currentNode.childNodes.length) {
      return null; // Path is invalid or node no longer exists
    }
    currentNode = currentNode.childNodes[index];
  }
  return currentNode;
};

// Function to save the current cursor/selection range (using paths)
const saveSelection = (editorElement) => {
  const selection = window.getSelection();
  // Ensure selection is within the editor element
  if (
    !selection ||
    selection.rangeCount === 0 ||
    !editorElement.contains(selection.anchorNode)
  ) {
    return null;
  }

  const range = selection.getRangeAt(0);
  return {
    startPath: getPathToNode(range.startContainer, editorElement),
    startOffset: range.startOffset,
    endPath: getPathToNode(range.endContainer, editorElement),
    endOffset: range.endOffset,
  };
};

// Function to restore the cursor/selection range (using paths)
const restoreSelection = (savedSel, editorElement) => {
  if (!savedSel || !editorElement) {
    editorElement && editorElement.focus(); // Just focus if no selection to restore
    return false;
  }

  const selection = window.getSelection();
  const range = document.createRange();

  const startNode = getNodeFromPath(savedSel.startPath, editorElement);
  const endNode = getNodeFromPath(savedSel.endPath, editorElement);

  if (startNode && endNode) {
    try {
      // Ensure offsets are within the bounds of the text node length or childNodes length
      const actualStartOffset =
        startNode.nodeType === Node.TEXT_NODE
          ? Math.min(savedSel.startOffset, startNode.textContent.length)
          : Math.min(savedSel.startOffset, startNode.childNodes.length);
      const actualEndOffset =
        endNode.nodeType === Node.TEXT_NODE
          ? Math.min(savedSel.endOffset, endNode.textContent.length)
          : Math.min(savedSel.endOffset, endNode.childNodes.length);

      range.setStart(startNode, actualStartOffset);
      range.setEnd(endNode, actualEndOffset);
      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    } catch (e) {
      console.warn("Error restoring selection with paths:", e);
    }
  }

  // Fallback: if restoration fails for specific range, try to focus at the end
  editorElement.focus();
  selection.selectAllChildren(editorElement);
  selection.collapseToEnd();
  return false;
};

// Main TextEditor component
const App = () => {
  // Ref to the content editable div
  const editorRef = useRef(null);
  // State for the actual content of the editor
  const [editorContent, setEditorContent] = useState(
    "<p>Start typing here...</p>"
  );
  // State for image URL input
  const [imageUrl, setImageUrl] = useState("");
  // State for selected image file (for PC upload)
  const [imageFile, setImageFile] = useState(null);
  // State to store the selected font family
  const [fontFamily, setFontFamily] = useState("Arial");
  // State to store the selected font size (HTML font sizes 1-7, mapped to pt for display)
  const [fontSize, setFontSize] = useState("3");
  // State to store the selected font color
  const [fontColor, setFontColor] = useState("#000000");
  // State to store the selected highlight color
  const [highlightColor, setHighlightColor] = useState("#FFFF00");

  // Define font family options with their actual names for display and styling
  const fontFamilies = [
    { name: "Arial", value: "Arial" },
    { name: "Verdana", value: "Verdana" },
    { name: "Georgia", value: "Georgia" },
    { name: "Times New Roman", value: "Times New Roman" },
    { name: "Courier New", value: "Courier New" },
    { name: "Inter", value: "Inter" }, // Assumes 'Inter' font is available (e.g., via Tailwind CSS)
  ];

  // Mapping from document.execCommand fontSize (1-7) to typical pt values for display
  const fontSizeMap = {
    1: "8pt",
    2: "10pt",
    3: "12pt",
    4: "14pt",
    5: "18pt",
    6: "24pt",
    7: "36pt",
  };

  // State to temporarily hold the selection before a React render cycle for applyCommand
  const savedSelectionRef = useRef(null);

  // Function to apply a command to the selected text
  const applyCommand = (command, value = null) => {
    if (editorRef.current) {
      editorRef.current.focus(); // Ensure the editor is focused first
      savedSelectionRef.current = saveSelection(editorRef.current); // Save selection immediately after focus

      document.execCommand(command, false, value);

      // Capture the new content immediately after execCommand
      const newContent = editorRef.current.innerHTML;
      setEditorContent(newContent); // This triggers the useEffect for content update and cursor restoration
    }
  };

  // Custom function to insert image at the precise cursor position
  const insertImageAtCursor = (src, editorElement) => {
    editorElement.focus(); // Ensure editor is focused FIRST

    const selection = window.getSelection();
    let range;

    // Get the current range. If none or outside editor, create one at the end.
    if (
      selection.rangeCount > 0 &&
      editorElement.contains(selection.anchorNode)
    ) {
      range = selection.getRangeAt(0);
    } else {
      range = document.createRange();
      range.selectNodeContents(editorElement);
      range.collapse(false); // Collapses the range to the end
    }

    // NO savedSelectionRef.current = saveSelection(editorElement); here.
    // We are directly manipulating and setting the selection afterwards.

    const img = document.createElement("img");
    img.src = src;
    img.alt = "Inserted Image";
    img.classList.add(
      "max-w-full",
      "h-auto",
      "rounded-lg",
      "shadow-md",
      "my-2"
    );
    // No draggable attribute

    // Delete any selected content before inserting
    range.deleteContents();
    // Insert the new image node at the exact range position
    range.insertNode(img);

    // Set cursor AFTER the newly inserted image for continuous typing
    range.setStartAfter(img);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);

    // Update React state to reflect the DOM changes
    setEditorContent(editorElement.innerHTML);
  };

  // Handler for inserting an image from URL
  const handleInsertImageFromURL = () => {
    if (imageUrl) {
      // Call insertImageAtCursor which handles its own focus and selection setting
      insertImageAtCursor(imageUrl, editorRef.current);
      setImageUrl(""); // Clear the input after insertion
    }
  };

  // Handler for file input change (for PC image upload)
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImageUrl(""); // Clear the URL input if a file is selected

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Image = reader.result;
        console.log(
          "Generated Base64 Image Data:",
          base64Image.substring(0, 50) + "..."
        );
        // Call insertImageAtCursor which handles its own focus and selection setting
        insertImageAtCursor(base64Image, editorRef.current);
        setImageFile(null); // Clear file state
      };
      reader.readAsDataURL(file);
    }
    e.target.value = null; // Clear file input for re-uploading same file
  };

  // Handlers for font changes etc. - they all call `applyCommand` which handles selection.
  const handleChangeFontFamily = (e) => {
    const newFontFamily = e.target.value;
    setFontFamily(newFontFamily);
    applyCommand("fontName", newFontFamily);
  };

  const handleChangeFontSize = (e) => {
    const newFontSize = e.target.value;
    setFontSize(newFontSize);
    applyCommand("fontSize", newFontSize);
  };

  const handleChangeFontColor = (e) => {
    const newColor = e.target.value;
    setFontColor(newColor);
    applyCommand("foreColor", newColor);
  };

  const handleChangeHighlightColor = (e) => {
    const newColor = e.target.value;
    setHighlightColor(newColor);
    applyCommand("backColor", newColor);
  };

  // Sync editor's internal content with React state on every input event (user typing)
  const handleEditorInput = () => {
    if (editorRef.current) {
      savedSelectionRef.current = saveSelection(editorRef.current);
      setEditorContent(editorRef.current.innerHTML);
    }
  };

  // Use useEffect to restore the cursor position after React's render
  useEffect(() => {
    if (editorRef.current) {
      // Only attempt to restore selection if one was saved by applyCommand (for text formatting)
      if (savedSelectionRef.current) {
        restoreSelection(savedSelectionRef.current, editorRef.current);
        savedSelectionRef.current = null; // Clear saved selection after use
      } else {
        // Fallback for initial load, user typing, or after direct DOM manipulation (like image insertion):
        // Ensure focus and cursor is at the end, but only if the editor isn't already focused by the user.
        // This prevents stealing focus during active typing, and helps ensure cursor is visible.
        if (editorRef.current !== document.activeElement) {
          editorRef.current.focus();
          const selection = window.getSelection();
          selection.selectAllChildren(editorRef.current);
          selection.collapseToEnd();
        }
      }
      // Note: dangerouslySetInnerHTML={{ __html: editorContent }} already handles updating the content.
      // We are explicitly NOT setting editorRef.current.innerHTML = editorContent here,
      // as it can cause conflicts/flickering with React's own reconciliation.
    }
  }, [editorContent]); // Re-run effect when editorContent state changes

  // Initial focus on mount
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.focus();
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-4 font-inter">
      {/* Custom styles for blockquote and lists within the editor content */}
      <style>{`
        .editor-content {
          /* Add will-change to hint browser for rendering optimizations */
          will-change: contents, color, font-size, font-family, font-weight, background-color;
          /* Setting a default font-size and line-height directly in the content-editable div
             can sometimes help prevent unexpected reflows/blurs */
          font-size: 1rem; /* Default font size */
          line-height: 1.6; /* Default line height */
          -webkit-font-smoothing: antialiased; /* macOS font smoothing */
          -moz-osx-font-smoothing: grayscale; /* Firefox font smoothing */
        }
        .editor-content blockquote {
          margin: 1rem 2.5rem; /* Equivalent to my-4 mx-10 in Tailwind */
          padding: 0.5rem 1rem; /* Equivalent to py-2 px-4 in Tailwind */
          border-left: 5px solid #ccc; /* Equivalent to border-l-4 border-gray-300 */
          color: #666; /* Equivalent to text-gray-600 */
          font-style: italic; /* Equivalent to italic */
          background-color: #f9f9f9; /* Equivalent to bg-gray-50 */
          border-radius: 0.25rem; /* Equivalent to rounded */
        }
        .editor-content img {
            max-width: 100%; /* Equivalent to max-w-full */
            height: auto; /* Equivalent to h-auto */
            border-radius: 0.5rem; /* Equivalent to rounded-lg */
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); /* Equivalent to shadow-md */
            margin-top: 0.5rem; /* Equivalent to my-2 */
            margin-bottom: 0.5rem;
        }
        .editor-content ol,
        .editor-content ul {
            margin-left: 25px; /* Adjust as needed for visual consistency */
            margin-bottom: 1rem; /* Equivalent to mb-4 */
            padding-left: 0; /* Equivalent to pl-0 */
            list-style-position: outside; /* Equivalent to list-outside */
            color: #333; /* Equivalent to text-gray-800 for markers/numbers */
        }
        .editor-content ul {
            list-style-type: disc; /* Equivalent to list-disc */
        }
        .editor-content ol {
            list-style-type: decimal; /* Equivalent to list-decimal */
        }
        .editor-content li {
            margin-bottom: 0.5rem; /* Equivalent to mb-2 */
            line-height: 1.5; /* Equivalent to leading-normal */
            color: #444; /* Equivalent to text-gray-700 */
        }
        /* Nested list styling */
        .editor-content ul ul {
            list-style-type: circle; /* Equivalent to list-circle */
        }
        .editor-content ul ul ul {
            list-style-type: square; /* Equivalent to list-square */
        }
      `}</style>

      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-xl overflow-hidden">
        {/* Toolbar for text formatting */}
        <div className="flex flex-wrap items-center justify-center p-4 bg-gray-200 border-b border-gray-300 rounded-t-lg">
          {/* Bold, Italic, Underline buttons */}
          <button
            onClick={() => applyCommand("bold")}
            className="px-3 py-2 m-1 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Bold"
          >
            <i className="fas fa-bold"></i>
          </button>
          <button
            onClick={() => applyCommand("italic")}
            className="px-3 py-2 m-1 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Italic"
          >
            <i className="fas fa-italic"></i>
          </button>
          <button
            onClick={() => applyCommand("underline")}
            className="px-3 py-2 m-1 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Underline"
          >
            <i className="fas fa-underline"></i>
          </button>

          {/* Alignment buttons */}
          <button
            onClick={() => applyCommand("justifyLeft")}
            className="px-3 py-2 m-1 bg-green-500 text-white rounded-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Align Left"
          >
            <i className="fas fa-align-left"></i>
          </button>
          <button
            onClick={() => applyCommand("justifyCenter")}
            className="px-3 py-2 m-1 bg-green-500 text-white rounded-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Align Center"
          >
            <i className="fas fa-align-center"></i>
          </button>
          <button
            onClick={() => applyCommand("justifyRight")}
            className="px-3 py-2 m-1 bg-green-500 text-white rounded-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Align Right"
          >
            <i className="fas fa-align-right"></i>
          </button>

          {/* Font Family selection */}
          <select
            onChange={handleChangeFontFamily}
            value={fontFamily}
            className="p-2 m-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition ease-in-out duration-150"
            title="Font Family"
          >
            {fontFamilies.map((font) => (
              <option
                key={font.value}
                value={font.value}
                style={{ fontFamily: font.value }}
              >
                {font.name}
              </option>
            ))}
          </select>

          {/* Font Size selection */}
          <select
            onChange={handleChangeFontSize}
            value={fontSize}
            className="p-2 m-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition ease-in-out duration-150"
            title="Font Size"
          >
            {[1, 2, 3, 4, 5, 6, 7].map((size) => (
              <option key={size} value={size}>
                {fontSizeMap[size]} {/* Display pt value */}
              </option>
            ))}
          </select>

          {/* Font Color input */}
          <label className="flex items-center p-2 m-1 bg-gray-100 rounded-md shadow-inner">
            <span className="mr-2 text-sm text-gray-700">Font Color:</span>
            <input
              type="color"
              value={fontColor}
              onChange={handleChangeFontColor}
              className="w-8 h-8 rounded-full cursor-pointer border border-gray-300"
              title="Font Color"
            />
          </label>

          {/* Highlight Color input */}
          <label className="flex items-center p-2 m-1 bg-gray-100 rounded-md shadow-inner">
            <span className="mr-2 text-sm text-gray-700">Highlight:</span>
            <input
              type="color"
              value={highlightColor}
              onChange={handleChangeHighlightColor}
              className="w-8 h-8 rounded-full cursor-pointer border border-gray-300"
              title="Highlight Color"
            />
          </label>

          {/* List buttons */}
          <button
            onClick={() => applyCommand("insertOrderedList")}
            className="px-3 py-2 m-1 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Ordered List"
          >
            <i className="fas fa-list-ol"></i>
          </button>
          <button
            onClick={() => applyCommand("insertUnorderedList")}
            className="px-3 py-2 m-1 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Unordered List"
          >
            <i className="fas fa-list-ul"></i>
          </button>

          {/* Indent/Outdent buttons */}
          <button
            onClick={() => applyCommand("indent")}
            className="px-3 py-2 m-1 bg-purple-500 text-white rounded-md hover:bg-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Indent (Block-level)"
          >
            <i className="fas fa-indent"></i>
          </button>
          <button
            onClick={() => applyCommand("outdent")}
            className="px-3 py-2 m-1 bg-purple-500 text-white rounded-md hover:bg-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Outdent (Block-level)"
          >
            <i className="fas fa-outdent"></i>
          </button>

          {/* Blockquote button */}
          <button
            onClick={() => applyCommand("formatBlock", "blockquote")}
            className="px-3 py-2 m-1 bg-teal-500 text-white rounded-md hover:bg-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105"
            title="Quote"
          >
            <i className="fas fa-quote-right"></i>
          </button>

          {/* Image Insertion */}
          <div className="flex items-center p-2 m-1 bg-gray-100 rounded-md shadow-inner">
            {/* File input for PC upload - now automatically inserts */}
            <label className="px-3 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-50 cursor-pointer transition ease-in-out duration-150 transform hover:scale-105">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden" // Hide the default file input button
              />
              <i className="fas fa-upload mr-1"></i> Upload Image
            </label>
            {/* Input for image URL */}
            <input
              type="text"
              placeholder="Or paste Image URL"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="ml-2 p-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition ease-in-out duration-150 w-40"
            />
            <button
              onClick={handleInsertImageFromURL}
              className="px-3 py-2 bg-indigo-500 text-white rounded-md hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-50 transition ease-in-out duration-150 transform hover:scale-105 rounded-r-md"
              title="Insert Image from URL"
            >
              <i className="fas fa-link"></i> Insert URL
            </button>
          </div>
        </div>

        {/* Text editor area */}
        <div
          ref={editorRef}
          contentEditable={true}
          className="min-h-64 p-4 focus:outline-none text-gray-800 break-words leading-relaxed editor-content"
          // Attach onInput to capture changes made by user typing or execCommand
          onInput={handleEditorInput}
          dangerouslySetInnerHTML={{ __html: editorContent }} // Controlled by editorContent state
        ></div>
      </div>

      {/* Font Awesome for icons */}
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.3/css/all.min.css"
      />
      {/* Google Fonts for Inter */}
      <link
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap"
        rel="stylesheet"
      />
      {/* Tailwind CSS Script */}
      <script src="https://cdn.tailwindcss.com"></script>
    </div>
  );
};

export default App;
