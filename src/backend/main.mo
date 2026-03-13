import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Array "mo:core/Array";
import Runtime "mo:core/Runtime";

actor {
  let bookmarks = Map.empty<Principal, [Nat]>();

  // Add a bookmark for the caller
  public shared ({ caller }) func addBookmark(noteId : Nat) : async () {
    let existingBookmarks = switch (bookmarks.get(caller)) {
      case (null) { [] };
      case (?b) { b };
    };

    // Check if already bookmarked
    for (id in existingBookmarks.values()) {
      if (id == noteId) {
        Runtime.trap("Note already bookmarked");
      };
    };

    bookmarks.add(caller, existingBookmarks.concat([noteId]));
  };

  // Remove a bookmark for the caller
  public shared ({ caller }) func removeBookmark(noteId : Nat) : async () {
    switch (bookmarks.get(caller)) {
      case (null) { Runtime.trap("No bookmarks for caller") };
      case (?existingBookmarks) {
        let filteredBookmarks = existingBookmarks.filter(func(id) { id != noteId });
        bookmarks.add(caller, filteredBookmarks);
      };
    };
  };

  // Get all bookmarks for the caller
  public query ({ caller }) func getBookmarks() : async [Nat] {
    switch (bookmarks.get(caller)) {
      case (null) { [] };
      case (?userBookmarks) { userBookmarks };
    };
  };
};
